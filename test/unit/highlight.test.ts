import { expect, test } from "vitest";
import { tokenize } from "../../src/viewer/highlight.js";

test("finds keywords and strings, and keeps every character", () => {
  const line = `const name = await read("new.txt"); // constant`;
  const tokens = tokenize(line);
  expect(tokens.map(({ text }) => text).join("")).toBe(line);
  expect(tokens.filter(({ kind }) => kind === "keyword").map(({ text }) => text)).toEqual([
    "const",
    "await",
  ]);
  expect(tokens.find(({ kind }) => kind === "string")?.text).toBe('"new.txt"');
});
