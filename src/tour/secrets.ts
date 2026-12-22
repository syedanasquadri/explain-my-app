const MASK = "••••••••";

/** Formats that are only ever used for real credentials. */
const KNOWN_FORMATS = [
  /\bAKIA[0-9A-Z]{16}\b/g, // AWS
  /\bAIza[\w-]{35}/g, // Google
  /\bGOCSPX-[\w-]{20,}/g, // Google client secret
  /\bgh[pousr]_\w{30,}/g, // GitHub
  /\bgithub_pat_\w{30,}/g,
  /\bsk[-_][\w-]{20,}/g, // OpenAI, Anthropic, Stripe
  /\bxox[abprs]-[\w-]{10,}/g, // Slack
  /\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g, // JWT
];

/** A long literal given to something named like a secret, e.g. `JWT_SECRET = "..."`. */
const NAMED_SECRET =
  /((?:secret|passw(?:or)?d|api_?key|private_?key|access_?key)\w*["']?\s*[:=]\s*)(["'`])([^"'`\s]{8,})\2/gi;

/** A backup used when a setting is missing, e.g. `process.env.JWT_KEY ?? "dev-secret"`. */
const BACKUP_SECRET =
  /(\benv\.\w*(?:secret|key|token|passw)\w*\s*(?:\?\?|\|\|)\s*)(["'`])[^"'`\s]{4,}\2/gi;

/** Ordinary words in login code, such as a field's name or an error, e.g. `password: "required"`. */
const NOT_A_PASSWORD =
  /^(?:(?:current|new|old|confirm|repeat|user|login)?[-_]?password|required|invalid|incorrect)$/i;

/** The password inside a connection address, e.g. `postgres://user:password@host`. */
const CONNECTION_PASSWORD = /(\w+:\/\/[^\s:/@"'`]+:)([^\s@"'`$]+)(@)/g;

/** Hides anything that looks like a real credential, so it never reaches the page. */
export function maskSecrets(text: string): { text: string; found: boolean } {
  let masked = text;
  for (const format of KNOWN_FORMATS) masked = masked.replace(format, MASK);
  masked = masked
    .replace(BACKUP_SECRET, `$1$2${MASK}$2`)
    .replace(NAMED_SECRET, (all, name: string, quote: string, value: string) =>
      /passw/i.test(name) && NOT_A_PASSWORD.test(value) ? all : `${name}${quote}${MASK}${quote}`,
    )
    .replace(CONNECTION_PASSWORD, `$1${MASK}$3`);
  return { text: masked, found: masked !== text };
}
