import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";

/** Opens a page in the default browser. Returns false if that isn't possible. */
export function openInBrowser(file: string): Promise<boolean> {
  if (process.env.EXPLAIN_MY_APP_NO_OPEN) return Promise.resolve(false);

  const url = pathToFileURL(file).href;
  const [command, ...args] =
    process.platform === "darwin"
      ? ["open", url]
      : process.platform === "win32"
        ? ["rundll32", "url.dll,FileProtocolHandler", url]
        : ["xdg-open", url];

  return new Promise((resolve) => {
    // No shell, so nothing in the path can run as a command.
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.once("error", () => resolve(false));
    child.once("spawn", () => {
      child.unref();
      resolve(true);
    });
  });
}
