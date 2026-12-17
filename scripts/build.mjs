// Builds the MCP server (dist/index.js) and the page it fills in (dist/viewer.html).
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";

await rm("dist", { recursive: true, force: true });
await mkdir("dist");

await build({
  entryPoints: ["src/server/index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  packages: "external",
});

const bundle = (entryPoint, options) =>
  build({
    entryPoints: [entryPoint],
    bundle: true,
    minify: true,
    write: false,
    target: "es2022",
    legalComments: "inline",
    ...options,
  }).then(({ outputFiles }) => outputFiles[0].text);

const [script, styles, page] = await Promise.all([
  bundle("src/viewer/main.ts", { format: "iife" }),
  bundle("src/viewer/style.css", { loader: { ".woff2": "dataurl" } }),
  readFile("src/viewer/page.html", "utf8"),
]);

// One file with everything inside, so a tour opens without a server or internet.
const html = page
  .replace("__STYLES__", () => styles)
  .replace("__SCRIPT__", () => script.replaceAll("</script", "<\\/script"));
await writeFile("dist/viewer.html", html);

console.log(`Built dist/index.js and dist/viewer.html (${Math.round(html.length / 1024)} KB)`);
