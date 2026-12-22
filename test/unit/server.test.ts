import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createServer } from "../../src/server/create-server.js";
import type { GoogleSignInTour } from "../../src/tour/schema.js";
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

async function createTour(tour: GoogleSignInTour) {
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
    Object.assign(tour.steps.tap.code[0] ?? {}, { start: 500, end: 501, highlight: [500] });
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
    tour.steps.tap.explanation = "Closing a tag: </script><script>alert(1)</script>";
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
    tour.steps.keys.code = code;
    tour.steps.keep.code = code;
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
    tour.steps.tap.explanation = `The button sends the key ${key} to Google.`;
    tour.steps.tap.withoutThis = `Nobody could use ${key}.`;
    await createTour(tour);
    expect(await savedPage()).not.toContain(key);
  });
});
