// Makes a tour of an example app by calling the real MCP server, the way an AI tool does.
// Usage: npm run example -- [path to a tour.json]
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const file = path.resolve(process.argv[2] ?? "examples/shelf/tour.json");
const tour = JSON.parse(await readFile(file, "utf8"));
// Examples use paths relative to their own file. Real tours send absolute ones.
for (const folder of tour.folders) folder.path = path.resolve(path.dirname(file), folder.path);

const client = new Client({ name: "example", version: "1.0.0" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: ["dist/index.js"],
    env: process.env,
    stderr: "inherit",
  }),
);
const result = await client.callTool({ name: "create_tour", arguments: tour });
console.log(result.content[0].text);
await client.close();
if (result.isError) process.exitCode = 1;
