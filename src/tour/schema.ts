import { z } from "zod";

const codeReference = z
  .object({
    folder: z
      .string()
      .optional()
      .describe("Name of the folder the file is in. Leave out to use the first folder."),
    file: z.string().min(1).describe("Path of the file, relative to its folder."),
    start: z.int().min(1).describe("First line to show."),
    end: z.int().min(1).describe("Last line to show. Show 30 lines at most, ideally 4 to 12."),
    highlight: z
      .array(z.int().min(1))
      .min(1)
      .max(5)
      .describe("The 1 to 3 line numbers that matter most."),
  })
  .refine((ref) => ref.end >= ref.start, "end must not be before start")
  .refine((ref) => ref.end - ref.start < 30, "show 30 lines at most")
  .refine(
    (ref) => ref.highlight.every((line) => line >= ref.start && line <= ref.end),
    "highlight must only name lines between start and end",
  );

const step = z.object({
  explanation: z
    .string()
    .min(20)
    .max(420)
    .describe("What this app's code does here, in 1 to 4 short, plain sentences."),
  withoutThis: z
    .string()
    .max(200)
    .optional()
    .describe("One sentence on what would go wrong without this step."),
  code: z.array(codeReference).min(1).max(2),
});

/** What the AI sends: facts about one app's Google sign-in, and where the code for it is. */
export const googleSignInTour = z.object({
  folders: z
    .array(
      z.object({
        name: z.string().min(1).max(30).describe('A short name, such as "app" or "server".'),
        path: z.string().min(1).describe("Absolute path of the folder."),
      }),
    )
    .min(1)
    .max(4)
    .describe("The project's folder. Add a second one if the app and server are separate."),
  app: z.object({
    name: z.string().min(1).max(16),
    tagline: z.string().min(1).max(32).describe("What the app is, in a few words."),
    homeTitle: z
      .string()
      .min(1)
      .max(18)
      .describe('What people see after signing in, such as "Your books".'),
    device: z.enum(["phone", "browser"]).describe('"phone" for a mobile app, else "browser".'),
  }),
  facts: z.object({
    checksAudience: z
      .boolean()
      .describe("Whether the server checks that the ID token was made for this app (audience)."),
    rejection: z.object({
      status: z.int().min(400).max(599).describe("HTTP status sent for a bad ID token."),
      line: z.int().min(1).describe('Line that rejects it. It must be shown in the "check" step.'),
    }),
    userFields: z
      .array(z.string().min(1).max(14))
      .min(1)
      .max(3)
      .describe("Real column names from the users table."),
    accessKey: z.object({
      lasts: z.string().min(1).max(12).describe('How long it works, such as "15 minutes".'),
    }),
    refreshKey: z
      .object({
        lasts: z.string().min(1).max(12),
        stored: z
          .enum(["scrambled", "plain"])
          .describe('"scrambled" if the database keeps a hash, "plain" if it keeps the key.'),
      })
      .nullable()
      .describe("Null if the app makes only one key."),
  }),
  steps: z.object({
    tap: step.describe("The app opens Google's sign-in."),
    card: step.describe("The app receives the ID token from Google."),
    send: step.describe("The app sends the ID token to its own server."),
    check: step.describe("The server verifies the ID token and rejects bad ones."),
    lookup: step.describe("The server finds or creates the user in the database."),
    keys: step.describe("The server creates the session keys."),
    keep: step.describe("The app stores the keys and moves on."),
  }),
});

export type GoogleSignInTour = z.infer<typeof googleSignInTour>;
export type CodeReference = z.infer<typeof codeReference>;
export type StepId = keyof GoogleSignInTour["steps"];

export interface CodeLine {
  number: number;
  text: string;
  highlighted: boolean;
}

export interface Snippet {
  file: string;
  lines: CodeLine[];
}

export interface ReadyStep {
  id: StepId;
  title: string;
  place: string;
  explanation: string;
  withoutThis?: string;
  word?: { term: string; meaning: string };
  code: Snippet[];
}

/** What the page needs to show a tour. It holds no folder paths from the person's computer. */
export interface ReadyTour {
  app: GoogleSignInTour["app"];
  facts: GoogleSignInTour["facts"];
  steps: ReadyStep[];
}
