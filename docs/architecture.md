# How it's built

```mermaid
flowchart LR
  AI[AI coding tool] -- "1. get_tour_guide" --> Server[MCP server]
  AI -- "2. reads" --> Code[(Project code)]
  AI -- "3. create_tour" --> Server
  Server -- "4. checks every line" --> Code
  Server -- "5. saves and opens" --> Page[Tour in the browser]
```

## The parts

| Folder             | Job                                                                      |
| ------------------ | ------------------------------------------------------------------------ |
| `src/server`       | Talks to the AI tool over MCP, and opens the browser                     |
| `src/tour`         | Checks a tour, reads the code lines, hides secrets and fills in the page |
| `src/scenes`       | The guide the AI reads, and the words that never change                  |
| `src/viewer`       | The page: panel, player and 3D scene                                     |
| `src/viewer/scene` | `stage` draws, `props` are the objects, `story` is the animation         |

## Decisions

### The AI sends facts, not animation

Asking an AI to write Three.js code each time would be slow, use a lot of credits and give uneven results. Here it sends a small, checked set of facts (`src/tour/schema.ts`). The scene is designed once and adapts to them.

The cost is that every new topic needs a scene made by hand.

### The server reads the code itself

The AI sends file names and line numbers, never the code. The server reads those lines from disk, so a tour can't show code that doesn't exist. If a line is wrong, the AI gets an error that says what to fix.

This proves the code is real. It doesn't prove the explanation is right, which still depends on the AI.

### Gaps in the code are shown

If a server skips a check, the scene shows a yellow warning instead of a tick, and the AI is told to explain it. Learning that your own login has a hole is worth more than a perfect-looking tour.

### One timeline drives the scene

Every change in the scene belongs to one GSAP timeline, including what the drawn screens show. That makes Back, jumping between steps and recording work without extra code.

### A tour is one HTML file

Everything is inside it: code, fonts and 3D. It opens without a server or internet. The page is about 750 KB, most of which is Three.js and the fonts.

## Adding a scene

`create_tour` only knows Google sign-in for now. A second scene will need its own schema and guide in `src/scenes`, its own story in `src/viewer/scene`, and a way to choose between them. That last part is left out on purpose until there are two scenes to design it around.
