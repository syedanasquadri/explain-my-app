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
| `src/scenes`       | Each kind of login: its guide for the AI and the words that never change |
| `src/viewer`       | The page: card, player, colours and 3D scene                             |
| `src/viewer/scene` | `stage` draws, `props` are the objects, `stories` are the animations     |

## Decisions

### The AI sends facts, not animation

Asking an AI to write Three.js code each time would be slow, use a lot of credits and give uneven results. Here it sends a small, checked set of facts (`src/tour/schema.ts`). The scene is designed once and adapts to them.

The cost is that every new topic needs a scene made by hand.

### The server reads the code itself

The AI sends file names and line numbers, never the code. The server reads those lines from disk, so a tour can't show code that doesn't exist. If a line is wrong, the AI gets an error that says what to fix.

This proves the code is real. It doesn't prove the explanation is right, which still depends on the AI.

### Gaps in the code are shown

Learning that your own login has a hole is worth more than a perfect-looking tour, so problems get their own card on the step they belong to. They come from two places:

- **Our own checks** (`findRisks` in each scene, and secrets in `src/tour/prepare.ts`) catch a missing audience check, passwords that are saved badly, no limit on password tries, a refresh key saved as plain text and secrets in the shown code.
- **The AI** can add up to five more. The server checks that the line exists, but it can't check that the AI is right. The card says so.

### One card, one thing at a time

The scene fills the screen and all the words are on one card below the action, so nobody has to look back and forth. The card shows the explanation, the code or a problem, never all of them. The camera moves to keep the objects above the card, and long text scrolls inside it.

### Every colour comes from one

The AI sends the app's main colour and the line it found it on. `src/viewer/theme.ts` makes all the other shades from it, and limits how light or dark they get, so any colour stays readable. Two things don't follow the app: green means passed and yellow means a problem. The card people follow is yellow too, but turns blue in yellow, orange and lime apps.

### One timeline drives the scene

Every change in the scene belongs to one GSAP timeline, including what the drawn screens show. That makes Back, jumping between steps and recording work without extra code.

### A tour is one HTML file

Everything is inside it: code, fonts and 3D. It opens without a server or internet. The page is about 750 KB, most of which is Three.js and the fonts.

### One form for every kind of login

Some AI tools load the form of `create_tour` in every chat, even when nobody asks for a tour. So there is one form for all tours, each step is described once, and a test keeps it short. What each kind of login needs is in the guide, which the AI only reads when it makes a tour. `src/tour/prepare.ts` checks that the form has the right steps and facts, and tells the AI what is missing.

## Adding a scene

1. Add its name to `login` in `src/tour/schema.ts`, and any new steps and facts.
2. Describe it in `src/scenes`: the steps, the fixed words, the problems to look for and its part of the guide.
3. Animate it in `src/viewer/scene/stories`. `shared.ts` has the phone, server, database and keys, and the moves every login uses.
4. Add its opening text and its "try a fake one" words to `src/viewer/words.ts`.
5. Add a made-up app to `examples`.
