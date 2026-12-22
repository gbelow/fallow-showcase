# fallow

**A character generator and game runner for fallowRPG, a tabletop RPG I designed and wrote, built to show what a deterministic frontend looks like.**

**▶ Live demo: [fallow-app.vercel.app](https://fallow-app.vercel.app/)**, a series of short scenes against bots, then a free fight. It runs in your browser and needs no account.

> This repository is a public showcase. The source code is private. What you will find here is the design, the reasoning behind it, and [curated excerpts](excerpts/) of the real code that back up each claim. I am happy to walk through the full codebase in a call.

![The board mid-fight](media/board.png)

---

## The idea in one sentence

> **React is an integration layer. Authoritative game logic is not implemented inside components or hooks.**

The game is the stress test. In this ruleset, size, injuries, gear, afflictions, spells and other characters all feed into each other. A frontend that keeps its rules in components will break under that. So this project keeps them out: a pure TypeScript domain owns every rule and every derived number, and React only renders what the domain says and sends back what the player pressed.

```text
Domain (pure)  →  Zustand stores (non-authoritative)  →  hooks  →  thin UI components
```

## Built with AI

The majority of the code is written by AI. My part is the game and its rulebook, the architecture, and the rules the code has to follow: the layer boundaries enforced by lint, the testing gate, and the conventions in the project's working guide. The architecture is what makes that work. Every rule has one place to live, the layers are checked mechanically, and the invariant tests cover code that has not been written yet, so a change made by AI either lands where it belongs or fails the build.

## What that buys

* **One source of truth.** A number exists in one place. The sheet, the combat panel, the log and a tooltip cannot disagree, because none of them computes it. Nothing derived is stored, so nothing derived can go stale.
* **The UI cannot get a rule wrong.** A component has no rule to get wrong. It renders a projection and sends a command.
* **Bots are ordinary players.** A bot reads the same action panel a person sees and presses the same buttons. Because a press is data, the same path serves a click, a bot, a replay and a remote player at a multiplayer table.
* **Bugs are replayable.** A bug is a state plus a command, and both are plain data. It can be saved, replayed and bisected one step at a time.
* **Testing is cheap and honest.** Pure functions need no mocks and no DOM. 4,235 tests run in about ten seconds in plain Node, and a fuzzer plays seeded random sessions through the real stores.
* **It is explainable.** Every derived value is a list of labelled terms, so a tooltip shows exactly why a number is what it is. Rules cite the rulebook section they come from.

## The project at a glance

| | |
| --- | --- |
| Scope | Character creation and sheet, campaigns with parties on their own clocks, point-crawl exploration, downtime, combat and chases on a hex board with light, cover, height and climbing, bots, and peer-to-peer multiplayer |
| Size | ~105k lines of TypeScript, of which ~70k are the pure domain and ~14k are components; ~13k lines of tests |
| History | 1,300+ commits since August 2025, solo, with most of the code written by AI |
| Tests | 4,235 in the everyday suite (about 10 s), plus a board fuzzer run on its own |
| Hosting | A static site with no backend. Saves live in the browser (IndexedDB). Multiplayer is WebRTC between screens; the only server is a small Cloudflare Worker that introduces them |

## Highlights, with the code that proves them

| Claim | Excerpt |
| --- | --- |
| A derived value is a sum of labelled terms, so the number and its tooltip cannot drift | [`01-rule-terms.ts`](excerpts/01-rule-terms.ts) |
| Editing a derived value on the sheet writes the stored *base*, inverted through every modifier | [`02-inverting-lens.ts`](excerpts/02-inverting-lens.ts) |
| That inversion holds for every lens, checked by one loop over the registries | [`03-lens-inversion.test.ts`](excerpts/03-lens-inversion.test.ts) |
| A button is a pure `(state) => state` function that cites its rule | [`04-command.ts`](excerpts/04-command.ts) |
| Every press is data, with who may send it, so it can travel between screens | [`05-command-registry.ts`](excerpts/05-command-registry.ts) |
| Every command in the app is checked for purity against a deep-frozen state, and a new command fails the suite until it is covered | [`06-command-purity.test.ts`](excerpts/06-command-purity.test.ts) |
| The layering is enforced by lint, not by convention | [`07-eslint-layering.mjs`](excerpts/07-eslint-layering.mjs) |
| Components re-render on the derived value, not on the character reference | [`08-selector-hook.tsx`](excerpts/08-selector-hook.tsx) |

## Read more

* [Architecture](docs/architecture.md): the layers, the parts of play, actions as data, and the rules that keep the boundaries.
* [Testing](docs/testing.md): a test suite as a filter, not a coverage target, and the board fuzzer.
* [Design decisions and tradeoffs](docs/decisions.md): what was chosen, what it costs, and why it was worth it.

## Screens

| | |
| --- | --- |
| ![Character sheet](media/sheet.png) | ![Action log](media/log.png) |
| Character sheet: every number is derived and editable | The action log, built to teach the game |

![A turn in the demo](media/demo.gif)

## Tech stack

* **Framework:** Next.js 16 (App Router, static export), Turbopack
* **UI:** React 19, Tailwind CSS v4, PixiJS for the board, three.js for dice
* **Language:** TypeScript (strict), Zod 4 for every type
* **State:** Zustand
* **Persistence:** IndexedDB in the browser, JSON content bundled with the site
* **Multiplayer:** WebRTC data channels, introduced by a Cloudflare Worker
* **Tests:** Vitest

---

Made by **Guilherme Below**, full-stack engineer.

The excerpts in this repository are shown for reading. All rights reserved.
