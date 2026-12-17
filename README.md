# Explain My App

**Ask your AI coding tool how your app works, and get an animated 3D tour of your own code.**

![A phone, Google, a server and a database. A yellow ID card travels between them while the real code lines are shown beside the scene.](docs/tour.gif)

AI can write an app faster than most people can understand it. Explain My App is an [MCP](https://modelcontextprotocol.io) server for people who built something with AI and now want to know how it works, whether for an interview, a bug, or their own curiosity.

## How it works

1. You ask Claude Code or Cursor: _"Show me how login works in my app."_
2. Your AI reads your code and writes a short explanation for each step.
3. Explain My App checks every file and line it points at, then builds the tour.
4. The tour opens in your browser, with your app's name and your real code.

The AI fills in facts and never writes the animation, so a tour is quick to make and always looks finished.

## What works today

This is an early version with one scene: **Google sign-in**, where an app sends Google's ID token to its own server. It fits phone apps and websites, with one session key or two.

Other kinds of login, such as email and password or NextAuth, don't have a scene yet. The tool asks the AI to say so instead of forcing a wrong explanation.

## Try it

You need Node.js 20 or newer. It isn't on npm yet, so build it first:

```bash
git clone https://github.com/syedanasquadri/explain-my-app.git
cd explain-my-app
npm install
npm run build
```

See a tour of the made-up example app:

```bash
npm run example
```

### Add it to Claude Code

```bash
claude mcp add explain-my-app -- node "$(pwd)/dist/index.js"
```

### Add it to Cursor

Put this in `~/.cursor/mcp.json`, with your own path:

```json
{
  "mcpServers": {
    "explain-my-app": {
      "command": "node",
      "args": ["/path/to/explain-my-app/dist/index.js"]
    }
  }
}
```

Then open your project and ask: _"Show me how login works in my app."_

## Your code stays yours

- Explain My App runs on your computer and sends nothing anywhere. Your AI tool still sees the code it reads, as it always does.
- It only reads files inside the folders it's given, and refuses `.env` and key files.
- Anything that looks like a real password or key is hidden in the tour, and you're told which line it's on. This catches common formats, not every possible secret, so look through a tour before you share it.
- Tours are saved in `~/.explain-my-app/tours`, outside your project, so they can't be committed by accident.

## Development

```bash
npm run check          # formatting, types, build and unit tests
npm run test:browser   # opens real tours in Chromium
```

The first browser test run needs `npx playwright install chromium`. To understand the code, start with [how it's built](docs/architecture.md).

## Built with

TypeScript, the [MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk), [Three.js](https://threejs.org), [GSAP](https://gsap.com), Zod, Vitest and Playwright. The fonts are Gabarito and Atkinson Hyperlegible.

It grew out of [Beyond Vibe Coding](https://syedanasquadri.github.io/Beyond-Vibe-Coding/), a free handbook on building real products with AI.
