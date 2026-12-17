# Explain My App

See how your own app works, as an animated 3D tour.

It's for people who built an app with AI and can't yet explain how it works. You ask your AI coding tool to show you your app. It reads your code, and a tour opens in your browser with your real files beside each scene.

## Where it is now

One working scene: **how Google sign-in works**, using a small made-up app called Shelf. The installable tool doesn't exist yet.

## Run it

```bash
npm install
npm run build      # creates dist/index.html, open it in a browser
npm test
```

After changing a tour or the example app, read the code lines again:

```bash
npm run extract
```

## How it fits together

| Folder | What it does |
|---|---|
| `tours/` | What each step says and which lines of code it shows. The user's AI will write this part. |
| `scripts/extract.mjs` | Copies the real lines from the project. It fails if a file or line doesn't exist, so a tour can't invent code. |
| `examples/shelf/` | The made-up app that the current tour explains. |
| `src/` | The 3D scene and the page, made with Three.js and GSAP. |

The AI fills in the details and never writes the animation, so every tour looks finished.

## Next

1. Improve the interface.
2. Separate the sign-in scene from Shelf, so it works for another app.
3. Build the MCP server that Cursor and Claude Code can use.
4. Add more scenes: API request, database, file upload.

## Keep private code out

Only add tours of the example app to this repo. A tour holds real lines of code, so one made from a private project would share that code.
