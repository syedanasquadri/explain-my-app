#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./create-server.js";

// Both paths are relative to dist/index.js, where this file ends up.
const packageFile = new URL("../package.json", import.meta.url);
const templatePath = fileURLToPath(new URL("./viewer.html", import.meta.url));

const { version } = JSON.parse(await readFile(packageFile, "utf8")) as { version: string };
await createServer({ version, templatePath }).connect(new StdioServerTransport());
