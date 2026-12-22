import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { readSnippet, TourError } from "../../src/tour/code.js";

let root: string;
let project: string;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "explain-my-app-"));
  project = path.join(root, "project");
  await mkdir(path.join(project, "src"), { recursive: true });
  await writeFile(path.join(root, "private.ts"), "outside");
  await writeFile(path.join(project, ".env"), "TOKEN=1");
  await writeFile(
    path.join(project, "src/app.ts"),
    'if (ok) {\n  go();\n\n  const apiKey = "abcd1234efgh";\n}',
  );
  await symlink(path.join(root, "private.ts"), path.join(project, "link.ts"));
});
afterAll(() => rm(root, { recursive: true, force: true }));

const read = (file: string, start = 1, end = 1, highlight = [start], folder?: string) =>
  readSnippet({ folder, file, start, end, highlight }, [{ name: "app", path: project }]);

describe("readSnippet", () => {
  test("copies the real lines, without the indent they share", async () => {
    const { snippet } = await read("src/app.ts", 2, 2);
    expect(snippet).toEqual({
      file: "src/app.ts",
      lines: [{ number: 2, text: "go();", highlighted: true }],
    });
  });

  test("shows a short path, even if the AI sends a full one", async () => {
    const { snippet } = await read(path.join(project, "src/app.ts"));
    expect(snippet.file).toBe("src/app.ts");
  });

  test("hides secrets and says which line they were on", async () => {
    const { snippet, secretLines } = await read("src/app.ts", 2, 4);
    expect(secretLines).toEqual([4]);
    expect(JSON.stringify(snippet)).not.toContain("abcd1234efgh");
  });

  test.each([
    ["a file that doesn't exist", () => read("src/nope.ts"), /doesn't exist/],
    ["a line that doesn't exist", () => read("src/app.ts", 2, 99), /has 5 lines/],
    ["highlighting an empty line", () => read("src/app.ts", 2, 4, [3]), /is empty/],
    ["an unknown folder", () => read("src/app.ts", 1, 1, [1], "server"), /no folder called/],
    ["leaving the project", () => read("../private.ts"), /outside the project/],
    ["leaving the project through a link", () => read("link.ts"), /outside the project/],
    ["a file made for secrets", () => read(".env"), /can hold secrets/],
    ["a folder", () => read("src"), /isn't a file/],
  ])("refuses %s", async (_, attempt, message) => {
    const error = await attempt().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(TourError);
    expect((error as Error).message).toMatch(message);
  });
});
