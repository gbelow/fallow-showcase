# Design decisions and tradeoffs

[← Back to the overview](../README.md)

The central decision was to model the game as a deterministic domain that fully owns rules, invariants and data interpretation, with the UI as a pure consumer. A rule change is then a domain change alone, with no coordinated edits across components, stores and persistence. It trades flexibility at the edges for clarity at the core, and it stops the UI from quietly drifting away from the rules it represents.

## No global derived-state library

Redux was rejected for its boilerplate and for its focus on action-based mutation rather than memoized computation. Zustand is used only to bound memoization and re-renders. Derived values are recomputed from the domain and never stored.

## Projections make small UI changes cost more

Putting a screen's shape in a projection, instead of computing it in the component, means that even a small front-end change (one more column, a different grouping) is a change in two places: the domain shape, then the component. That is a real tax, and in a hand-written codebase it would often not be worth paying.

Here it is worth it, because most of this code is written by AI, and the indirection is not hard for AI: the pattern is regular, the layers are enforced by lint, and the places to edit are always the same. The cost falls on the part that is cheap to automate, and the benefit, a UI that cannot drift from the rules, stays.

## Documents, not tables

The system works on whole aggregates (characters, campaigns, profiles, collections) with no joins. A campaign is a document that names its characters by id. This keeps iteration fast and makes data evolution an explicit responsibility of the domain.

## Lossy ingestion

Stored data is loaded best-effort. Arbitrary JSON is parsed through permissive schemas and merged onto a fully defaulted object, and only fields whose name and type match survive. Consumers never parse defensively, and old saves always load as the schema grows.

The cost is that a malformed or renamed field disappears silently instead of failing loudly. The choice rests on the domain being the authoritative interpreter of stored data: if the shape of a field changes, the domain decides what an old value means, not each consumer.

## No backend

Everything runs in the browser. Saves live in IndexedDB per profile, with a backup file the player can keep. Multiplayer is WebRTC data channels from each player's screen to the game master's, and the GM's screen is the authority for the table. The only process besides the static files is a small Cloudflare Worker that introduces the peers. The project has no running costs and holds no one's data.

## Its own board, no virtual tabletop integration

The app is meant to be played online, with each character belonging to a player and every action needing input from several of them. Positions, paths, triggers, lighting and visibility decide an action, which makes them rules, so the app has to be the authority over them. A virtual tabletop would hold its own copy of that state and make the app negotiate with it. So the board has its own renderer (PixiJS), and the cost is giving up the ecosystem of existing tabletop tools.

## The rulebook is the source of truth for rules; the app is the source of truth for content

The rules (formulas, tables, terminology) come from the game's rulebook, which I wrote and keep in LaTeX in a separate repository. The code encodes each one once and cites the section it comes from where a formula is not obvious. Where code and book disagree, that is reported, not silently resolved.

The content (abilities, spells, gear, races, maps, events) is authored in the app's own editors and stored as JSON, so an edit is made once and applies everywhere.
