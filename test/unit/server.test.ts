import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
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
});
