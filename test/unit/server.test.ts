import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { scenes } from "../../src/scenes/index.js";
import { createServer } from "../../src/server/create-server.js";
import { findStep } from "../../src/tour/prepare.js";
import type { TourForm } from "../../src/tour/schema.js";
import { loadExample } from "../example-tour.js";

let folder: string;
let client: Client;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "explain-my-app-"));
  const templatePath = path.join(folder, "viewer.html");
  await writeFile(templatePath, "<script>__TOUR_DATA__</script>");
  vi.stubEnv("EXPLAIN_MY_APP_NO_OPEN", "1");
  vi.stubEnv("EXPLAIN_MY_APP_DIR", path.join(folder, "tours"));

  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "1.0.0" });
  await createServer({ version: "1.0.0", templatePath }).connect(serverSide);
  await client.connect(clientSide);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await client.close();
  await rm(folder, { recursive: true, force: true });
});

async function createTour(tour: TourForm) {
  const result = await client.callTool({ name: "create_tour", arguments: { ...tour } });
  const [content] = result.content as { text: string }[];
  return { failed: result.isError === true, message: content?.text ?? "" };
}

async function savedPage() {
  const tours = path.join(folder, "tours");
  const [file = ""] = await readdir(tours);
  return readFile(path.join(tours, file), "utf8");
}

describe("the MCP server", () => {
  test("offers a guide, a tour and a prompt", async () => {
    const { tools } = await client.listTools();
    const { prompts } = await client.listPrompts();
    expect(tools.map(({ name }) => name)).toEqual(["get_tour_guide", "create_tour"]);
    expect(prompts.map(({ name }) => name)).toEqual(["explain-login"]);
  });

  test("makes a tour that holds real code and no paths from the computer", async () => {
    const tour = await loadExample("shelf");
    const { failed, message } = await createTour(tour);
    expect(failed).toBe(false);
    expect(message).not.toContain("problems");

    const page = await savedPage();
    expect(page).toContain("await GoogleSignin.signIn()");
    expect(page).not.toContain(tour.folders[0]?.path);
  });

  test("warns when the server doesn't check who a card was made for", async () => {
    const { message } = await createTour(await loadExample("potluck"));
    expect(message).toContain("doesn't check that the ID token was made for Potluck");
  });

  test("tells the AI what to fix when a line doesn't exist", async () => {
    const tour = await loadExample("shelf");
    Object.assign(findStep(tour, "tap").code[0] ?? {}, { start: 500, end: 501, highlight: [500] });
    const { failed, message } = await createTour(tour);
    expect(failed).toBe(true);
    expect(message).toContain("line 501 doesn't exist");
  });

  test("needs the line that rejects a fake card to be on screen", async () => {
    const tour = await loadExample("shelf");
    tour.facts.rejection.line = 2;
    expect((await createTour(tour)).message).toContain("facts.rejection.line is 2");
  });

  test("keeps text from ending the script early", async () => {
    const tour = await loadExample("shelf");
    findStep(tour, "tap").explanation = "Closing a tag: </script><script>alert(1)</script>";
    await createTour(tour);
    expect((await savedPage()).match(/<\/script>/g)).toHaveLength(1);
  });

  test("puts the AI's own warnings on their step, with the real line", async () => {
    const { message } = await createTour(await loadExample("potluck"));
    expect(message).toContain("A stolen key can’t be switched off");
    const page = JSON.parse((await savedPage()).slice("<script>".length, -"</script>".length));
    const { warnings } = page.steps.find(({ id }: { id: string }) => id === "keys");
    expect(warnings).toHaveLength(1);
    expect(warnings[0].foundBy).toBe("ai");
    expect(warnings[0].code.lines).toMatchObject([{ number: 23, highlighted: true }]);
  });

  test("refuses a warning about a line that doesn't exist", async () => {
    const tour = await loadExample("potluck");
    Object.assign(tour.warnings[0] ?? {}, { line: 900 });
    const { failed, message } = await createTour(tour);
    expect(failed).toBe(true);
    expect(message).toContain("line 900 doesn't exist");
  });

  test("hides a key that the AI repeats in a warning", async () => {
    const tour = await loadExample("potluck");
    const key = `ghp_${"a1".repeat(18)}`;
    Object.assign(tour.warnings[0] ?? {}, { risk: `The code uses the key ${key} for everyone.` });
    const { message } = await createTour(tour);
    expect(message).not.toContain(key);
    expect(await savedPage()).not.toContain(key);
  });

  test("warns once about a secret, and never shows it", async () => {
    const project = path.join(folder, "project");
    await mkdir(project);
    await writeFile(path.join(project, "keys.ts"), 'const JWT_SECRET = "correct-horse";');
    const tour = await loadExample("shelf");
    tour.folders.push({ name: "extra", path: project });
    const code = [{ folder: "extra", file: "keys.ts", start: 1, end: 1, highlight: [1] }];
    findStep(tour, "keys").code = code;
    findStep(tour, "keep").code = code;
    const { message } = await createTour(tour);
    expect(message.match(/A secret is written in the code/g)).toHaveLength(1);
    expect(message + (await savedPage())).not.toContain("correct-horse");
  });

  test("checks the app's colour against the line it came from", async () => {
    const tour = await loadExample("shelf");
    Object.assign(tour.color ?? {}, { hex: "#ff0000" });
    const { failed, message } = await createTour(tour);
    expect(failed).toBe(true);
    expect(message).toContain("app/theme.ts:3 has #2456d6");

    // This line has no hex code, so there is nothing to compare with.
    Object.assign(tour.color ?? {}, { line: 1 });
    expect((await createTour(tour)).failed).toBe(false);
    tour.color = null;
    expect((await createTour(tour)).failed).toBe(false);
  });

  test.each([
    ["Android's order", '<color name="primary">#FF2456D6</color>', false],
    ["the web's order", "--brand: #2456d6ff;", false],
    ["another format beside a ticket number", "brand: 'hsl(223 71% 49%)', // #123", false],
    ["another colour", "--brand: #ff2456;", true],
  ])("reads a colour written in %s", async (_, line, refused) => {
    const project = path.join(folder, "colors");
    await mkdir(project);
    await writeFile(path.join(project, "colors.txt"), line);
    const tour = await loadExample("shelf");
    tour.folders.push({ name: "colors", path: project });
    tour.color = { folder: "colors", file: "colors.txt", line: 1, hex: "#2456d6" };
    expect((await createTour(tour)).failed).toBe(refused);
  });

  test("tells the person about a secret on a line that only a warning shows", async () => {
    const project = path.join(folder, "project");
    await mkdir(project);
    await writeFile(path.join(project, "keys.ts"), 'const JWT_SECRET = "correct-horse";');
    const tour = await loadExample("potluck");
    tour.folders.push({ name: "extra", path: project });
    Object.assign(tour.warnings[0] ?? {}, { folder: "extra", file: "keys.ts", line: 1 });
    const { message } = await createTour(tour);
    expect(message).toContain("extra/keys.ts:1 seems to contain a real secret");
    expect(message + (await savedPage())).not.toContain("correct-horse");
  });

  test("hides a key in an explanation", async () => {
    const tour = await loadExample("shelf");
    const key = `ghp_${"a1".repeat(18)}`;
    findStep(tour, "tap").explanation = `The button sends the key ${key} to Google.`;
    findStep(tour, "tap").withoutThis = `Nobody could use ${key}.`;
    await createTour(tour);
    expect(await savedPage()).not.toContain(key);
  });

  test("makes an email tour, and keeps it apart from the Google one", async () => {
    const google = await loadExample("shelf");
    const { failed, message } = await createTour(await loadExample("tempo"));
    expect(failed).toBe(false);
    expect(message).toContain("Someone could keep guessing passwords");
    expect(message).toContain("Strangers can find out who has an account");
    expect(message).not.toContain("ID token");

    await createTour({ ...google, app: { ...google.app, name: "Tempo" } });
    expect(await readdir(path.join(folder, "tours"))).toHaveLength(2);
  });

  test.each([
    ["plain", "Saved passwords can be turned back into real ones"],
    ["fast-hash", "Stolen passwords would be quick to guess"],
  ] as const)("warns about passwords saved as %s", async (passwordCheck, title) => {
    const tour = await loadExample("tempo");
    Object.assign(tour.facts, { passwordCheck, limitsAttempts: true });
    const { message } = await createTour(tour);
    expect(message).toContain(title);
    expect(message).not.toContain("keep guessing");
  });

  test("says what is missing when the form doesn't fit the kind of login", async () => {
    const wrongKind = await loadExample("shelf");
    wrongKind.login = "email";
    expect((await createTour(wrongKind)).message).toContain(
      "needs each of these steps once: type, send, lookup, check, keys, keep",
    );

    const twice = await loadExample("tempo");
    twice.steps.push(findStep(twice, "send"));
    expect((await createTour(twice)).failed).toBe(true);

    const noFact = await loadExample("tempo");
    delete noFact.facts.limitsAttempts;
    expect((await createTour(noFact)).message).toContain("needs facts.limitsAttempts");

    const lostWarning = await loadExample("tempo");
    Object.assign(lostWarning.warnings[0] ?? {}, { step: "card" });
    expect((await createTour(lostWarning)).message).toContain('has no step "card"');
  });

  test("keeps the form short, because some AI tools load it in every chat", async () => {
    const { tools } = await client.listTools();
    // About 4 characters are 1 token, so this is about 1,750 tokens.
    expect(JSON.stringify(tools).length).toBeLessThan(7000);
  });

  test("tells the AI about every step of every tour", async () => {
    const { content } = await client.callTool({ name: "get_tour_guide", arguments: {} });
    const [guide] = content as { text: string }[];
    for (const { steps, needs } of Object.values(scenes)) {
      for (const step of steps) expect(guide?.text).toContain(`- ${step}: `);
      for (const fact of needs) expect(guide?.text).toContain(fact);
    }
  });

  test("needs to know which file refuses the login when the step shows two", async () => {
    const tour = await loadExample("tempo");
    // The page's own file has a line 15 too, so a number alone could mean either.
    findStep(tour, "check").code.push({ file: "login.js", start: 13, end: 16, highlight: [15] });
    tour.facts.rejection.line = 15;
    expect((await createTour(tour)).message).toContain("web/login.js");

    tour.facts.rejection.file = "login.js";
    expect((await createTour(tour)).failed).toBe(true);

    Object.assign(tour.facts.rejection, { file: "server/login.js", line: 19 });
    expect((await createTour(tour)).failed).toBe(false);
    expect(await savedPage()).toContain('"refusal":{"file":"server/login.js","line":19}');
  });
});
