import { readFile } from "node:fs/promises";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { googleSignInGuide } from "../scenes/google-sign-in.js";
import { TourError } from "../tour/code.js";
import { renderPage, savePage } from "../tour/page.js";
import { prepareTour } from "../tour/prepare.js";
import { googleSignInTour } from "../tour/schema.js";
import { openInBrowser } from "./browser.js";

interface Options {
  version: string;
  /** Path of the built page that tours are placed into. */
  templatePath: string;
}

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });

export function createServer({ version, templatePath }: Options): McpServer {
  const server = new McpServer(
    { name: "explain-my-app", version },
    {
      instructions:
        "Shows people how their own app works, as an animated 3D tour with their real code. When someone asks to see or understand how login or Google sign-in works in their app, call get_tour_guide first, read their code, then call create_tour.",
    },
  );

  server.registerTool(
    "get_tour_guide",
    {
      title: "Get the tour guide",
      description:
        "Explains which tours exist, when one fits, and how to write it. Call this before create_tour.",
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () => text(googleSignInGuide),
  );

  server.registerTool(
    "create_tour",
    {
      title: "Create a Google sign-in tour",
      description:
        "Checks the code lines you found, builds an animated tour of the app's Google sign-in, and opens it in the browser. Call get_tour_guide first.",
      inputSchema: googleSignInTour.shape,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async (tour) => {
      try {
        const ready = await prepareTour(tour);
        const html = renderPage(await readFile(templatePath, "utf8"), ready);
        const file = await savePage(html, ready, tour.folders[0]?.path ?? "");
        const opened = await openInBrowser(file);

        const lines = [
          opened
            ? `The tour is open in the browser. It is saved at ${file}`
            : `The tour is ready. Ask the person to open this file in a browser: ${file}`,
        ];
        const warnings = ready.steps.flatMap((step) => step.warnings);
        if (warnings.length) {
          lines.push(
            "",
            "The tour shows these problems in their code. Tell the person about them, and that the ones you found still need checking:",
          );
          lines.push(
            ...warnings.map(({ title, risk, fix, foundBy }) => {
              const source = foundBy === "ai" ? "Found by you" : "Found by the tool";
              return `- ${title}. ${risk} ${fix} (${source})`;
            }),
          );
        }
        return text(lines.join("\n"));
      } catch (error) {
        if (!(error instanceof TourError)) throw error;
        return {
          ...text(`${error.message} Read the file again, then call create_tour with a fix.`),
          isError: true,
        };
      }
    },
  );

  server.registerPrompt(
    "explain-login",
    { title: "Show me how login works", description: "Make an animated tour of your app's login." },
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Show me how login works in my app. Use the explain-my-app tour if it fits my code.",
          },
        },
      ],
    }),
  );

  return server;
}
