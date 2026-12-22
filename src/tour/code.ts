import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import type { CodeReference, GoogleSignInTour, Snippet } from "./schema.js";
import { maskSecrets } from "./secrets.js";

const MAX_FILE_BYTES = 1_000_000;
const PRIVATE_FILES = /^\.env|\.(pem|key|p12|pfx|jks|keystore)$|^id_(rsa|ed25519|ecdsa)/i;

/** A problem the AI can fix by sending the tour again. */
export class TourError extends Error {}

/**
 * Reads the lines a tour points at. It throws if the file or a line doesn't exist,
 * so a tour can only ever show code that is really there.
 */
export async function readSnippet(
  reference: CodeReference,
  folders: GoogleSignInTour["folders"],
): Promise<{ snippet: Snippet; secretLines: number[] }> {
  const folder = reference.folder
    ? folders.find(({ name }) => name === reference.folder)
    : folders[0];
  if (!folder) throw new TourError(`There is no folder called "${reference.folder}".`);

  const { file, shownPath } = await findFile(folder.path, reference.file);
  const source = (await readFile(file, "utf8")).split(/\r?\n/);
  if (reference.end > source.length) {
    throw new TourError(
      `${reference.file} has ${source.length} lines, so line ${reference.end} doesn't exist.`,
    );
  }

  const shown = source.slice(reference.start - 1, reference.end);
  for (const line of reference.highlight) {
    if (!source[line - 1]?.trim()) {
      throw new TourError(`${reference.file}:${line} is empty, so it can't be highlighted.`);
    }
  }

  const indent = sharedIndent(shown);
  const secretLines: number[] = [];
  const lines = shown.map((raw, index) => {
    const number = reference.start + index;
    const { text, found } = maskSecrets(raw.slice(indent));
    if (found) secretLines.push(number);
    return { number, text, highlighted: reference.highlight.includes(number) };
  });

  return {
    // With several folders, the same file name can appear twice.
    snippet: { file: folders.length > 1 ? `${folder.name}/${shownPath}` : shownPath, lines },
    secretLines,
  };
}

async function findFile(folderPath: string, file: string) {
  if (!path.isAbsolute(folderPath)) {
    throw new TourError(`"${folderPath}" must be an absolute path.`);
  }

  let folder: string;
  try {
    folder = await realpath(folderPath);
  } catch {
    throw new TourError(`The folder ${folderPath} doesn't exist.`);
  }

  let target: string;
  try {
    // realpath follows links, so a link can't be used to leave the folder.
    target = await realpath(path.resolve(folder, file));
  } catch {
    throw new TourError(`${file} doesn't exist in ${folderPath}.`);
  }

  const relative = path.relative(folder, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new TourError(`${file} is outside the project folder.`);
  }
  if (PRIVATE_FILES.test(path.basename(target))) {
    throw new TourError(`${file} can hold secrets, so it can't be shown.`);
  }

  const info = await stat(target);
  if (!info.isFile()) throw new TourError(`${file} isn't a file.`);
  if (info.size > MAX_FILE_BYTES) throw new TourError(`${file} is too large to show.`);
  // Made from the folder, because the AI may send a full path that holds the person's name.
  return { file: target, shownPath: relative.replaceAll("\\", "/") };
}

function sharedIndent(lines: string[]): number {
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.length - line.trimStart().length);
  return indents.length ? Math.min(...indents) : 0;
}
