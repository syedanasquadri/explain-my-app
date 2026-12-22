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
      .describe("The 1 to 5 line numbers that matter most."),
  })
  .refine((ref) => ref.end >= ref.start, "end must not be before start")
  .refine((ref) => ref.end - ref.start < 30, "show 30 lines at most")
  .refine(
    (ref) => ref.highlight.every((line) => line >= ref.start && line <= ref.end),
    "highlight must only name lines between start and end",
  );

/** Every step of every tour. Each scene in src/scenes uses some of them, in its own order. */
const STEP_IDS = ["tap", "card", "type", "send", "check", "lookup", "keys", "keep"] as const;

const step = z.object({
  id: z.enum(STEP_IDS),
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

const lineReference = {
  folder: codeReference.shape.folder,
  file: codeReference.shape.file,
  line: z.int().min(1).describe("The line number."),
};

const color = z.object({
  ...lineReference,
  hex: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, 'must look like "#2456d6"')
    .describe("The colour as #rrggbb. Convert it if the code uses another format."),
});

const warning = z.object({
  ...lineReference,
  step: z.enum(STEP_IDS).describe("The step this problem belongs to."),
  title: z
    .string()
    .min(5)
    .max(70)
    .describe('What could happen, such as "Someone could get into another person\'s account".'),
  risk: z.string().min(20).max(300).describe("What the code does wrong and what that allows."),
  fix: z.string().min(10).max(200).describe("How to fix it, in one or two sentences."),
});

/**
 * What the AI sends: facts about one app's login, and where the code for it is.
 * Some AI tools load this form in every chat, so it is kept short. It has one shape for every
 * kind of login, and src/scenes says what each kind needs.
 */
export const tourForm = z.object({
  login: z.enum(["google", "email"]).describe("Which tour to make. The guide says which one fits."),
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
  color: color
    .nullable()
    .describe("The app's main colour and the line it is on. Null if there isn't a clear one."),
  warnings: z
    .array(warning)
    .max(5)
    .describe("Real problems you found in this login code. Empty if there are none."),
  facts: z.object({
    checksAudience: z
      .boolean()
      .optional()
      .describe("Google only. Whether the server checks that the ID token was made for this app."),
    passwordCheck: z
      .enum(["slow-hash", "fast-hash", "plain"])
      .optional()
      .describe("Email only. How passwords are saved: see the guide."),
    limitsAttempts: z
      .boolean()
      .optional()
      .describe("Email only. Whether the code limits how often someone can try a password."),
    rejection: z.object({
      status: z
        .int()
        .min(200)
        .max(599)
        .describe("HTTP status really sent for a bad token or password, even if it is 200 or 302."),
      file: z
        .string()
        .optional()
        .describe('File of that line. Needed if the "check" step shows two files.'),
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
  steps: z.array(step).describe("One for each step in the guide."),
});

export type TourForm = z.infer<typeof tourForm>;
export type LoginKind = TourForm["login"];
export type CodeReference = z.infer<typeof codeReference>;
export type LineReference = Pick<z.infer<typeof warning>, keyof typeof lineReference>;
export type StepId = (typeof STEP_IDS)[number];

export interface CodeLine {
  number: number;
  text: string;
  highlighted: boolean;
}

export interface Snippet {
  file: string;
  lines: CodeLine[];
}

export interface Warning {
  step: StepId;
  title: string;
  risk: string;
  fix: string;
  /** "ai" if the AI noticed it, "tool" if one of our own checks did. */
  foundBy: "ai" | "tool";
  code?: Snippet;
}

export interface ReadyStep {
  id: StepId;
  title: string;
  explanation: string;
  withoutThis?: string;
  word?: { term: string; meaning: string };
  code: Snippet[];
  warnings: Warning[];
}

/** What the page needs to show a tour. It holds no folder paths from the person's computer. */
export interface ReadyTour {
  login: LoginKind;
  app: TourForm["app"];
  /** The app's main colour as #rrggbb, or null to use a neutral one. */
  color: string | null;
  facts: TourForm["facts"];
  /** The line that refuses a fake card or a wrong password. */
  refusal: { file: string; line: number };
  steps: ReadyStep[];
}
