# Explain My App

**Ask your AI coding tool how your app works, and get an animated 3D tour of your own code.**

![A phone, Google, a server and a database. A yellow ID card travels between them while a card below explains each step.](docs/tour.gif)

AI can write an app faster than most people can understand it. Explain My App is an [MCP](https://modelcontextprotocol.io) server for people who built something with AI and now want to know how it works, whether for an interview, a bug, or their own curiosity.

## How it works

1. You ask Claude Code or Cursor: _"Show me how login works in my app."_
2. Your AI reads your code and writes a short explanation for each step.
3. Explain My App checks every file and line it points at, then builds the tour.
4. The tour opens in your browser, with your app's name, colours and real code.
5. If your AI spots a security problem on the way, the tour shows the line, the risk and how to fix it. AI can be wrong, so check before you change anything.

The AI fills in facts and never writes the animation, so a tour is quick to make and always looks finished.

## What works today

This is an early version with two tours. Both fit phone apps and websites, with one session key or two:

- **Google sign-in**, where the app sends Google's ID token to its own server.
- **Email and password**, where the app's own server checks the password.

![The email tour. The server scrambles the typed password and compares it with the scrambled copy from the database.](docs/email-tour.png)

Other kinds of login, such as Firebase, Clerk or magic links, don't have a tour yet. The tool asks the AI to say so instead of forcing a wrong explanation.

## Try it

You need Node.js 20 or newer.

### Claude Code

```bash
claude mcp add --scope user explain-my-app -- npx -y explain-my-app
```

This adds it to all your projects. If it doesn't connect on Windows, remove it with `claude mcp remove explain-my-app`, then use `cmd /c npx` in place of `npx`.

### Cursor

Put this in `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "explain-my-app": {
      "command": "npx",
      "args": ["-y", "explain-my-app"]
    }
  }
}
```

Then restart your AI tool, open your project and ask: _"Use explain-my-app to show me how login works in my app."_

Something wrong or missing? [Open an issue](https://github.com/syedanasquadri/explain-my-app/issues), but leave out private code.

## Your code stays yours

- Explain My App runs on your computer and sends nothing anywhere. Your AI tool still sees the code it reads, as it always does.
- It only reads files inside the folders it's given, and refuses `.env` and key files.
- Anything that looks like a real password or key is hidden in the tour, and you're told which line it's on. This catches common formats, not every possible secret, so look through a tour before you share it.
- Tours are saved in `~/.explain-my-app/tours`, outside your project, so they can't be committed by accident.

## Development

```bash
npm install
npm run build
npm run example        # opens a tour of a made-up app
npm run check          # formatting, types, build and unit tests
npm run test:browser   # opens real tours in Chromium
```

The first browser test run needs `npx playwright install chromium`. To understand the code, start with [how it's built](docs/architecture.md).

## Built with

TypeScript, the [MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk), [Three.js](https://threejs.org), [GSAP](https://gsap.com), Zod, Vitest and Playwright. The fonts are Gabarito and Atkinson Hyperlegible.

It grew out of [Beyond Vibe Coding](https://syedanasquadri.github.io/Beyond-Vibe-Coding/), a free handbook on building real products with AI.

## Licence

[MIT](LICENSE). Tour pages also include work under [other licences](THIRD_PARTY_NOTICES.md).
