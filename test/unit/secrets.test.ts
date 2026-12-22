import { describe, expect, test } from "vitest";
import { maskSecrets } from "../../src/tour/secrets.js";

// Built from pieces, so secret scanners don't mistake these for real keys.
const fake = {
  aws: `AKIA${"A1".repeat(8)}`,
  github: `ghp_${"a1".repeat(18)}`,
  google: `AIza${"b".repeat(35)}`,
};

describe("maskSecrets", () => {
  test.each(Object.entries(fake))("hides a %s key", (_, key) => {
    const result = maskSecrets(`connect("${key}")`);
    expect(result.found).toBe(true);
    expect(result.text).not.toContain(key);
  });

  test("hides a value given to something named like a secret", () => {
    expect(maskSecrets('const JWT_SECRET = "correct-horse";').text).not.toContain("correct-horse");
    expect(maskSecrets("{ apiKey: 'abc12345xyz' }").text).not.toContain("abc12345xyz");
  });

  test("hides a backup secret, but not other backup values", () => {
    const { text, found } = maskSecrets('const signing = process.env.JWT_KEY ?? "larder-dev";');
    expect(found).toBe(true);
    expect(text).not.toContain("larder-dev");
    expect(maskSecrets('const url = process.env.API_URL ?? "localhost";').found).toBe(false);
  });

  test("still hides a real password next to an ordinary word", () => {
    const { text, found } = maskSecrets('{ password: "required", dbPassword: "sunshine42" }');
    expect(found).toBe(true);
    expect(text).toContain("required");
    expect(text).not.toContain("sunshine42");
    // Only names with "password" are let through. A secret is never an ordinary word.
    expect(maskSecrets('const JWT_SECRET = "password";').found).toBe(true);
  });

  test("hides only the password in a database address", () => {
    const { text } = maskSecrets("postgres://sam:hunter2@db.example.com/app");
    expect(text).toMatch(/^postgres:\/\/sam:•+@db\.example\.com\/app$/);
  });

  test.each([
    "const secret = process.env.JWT_SECRET;",
    'const passwordLabel = "Your password";',
    'new LocalStrategy({ passwordField: "password" })',
    'errors.password = "Required";',
    '{ autoComplete: "current-password", password: "required" }',
    "jwt.sign({ userId }, getSecret());",
    "`postgres://$" + "{user}:$" + "{password}@host`",
  ])("leaves ordinary code alone: %s", (line) => {
    expect(maskSecrets(line)).toEqual({ text: line, found: false });
  });
});
