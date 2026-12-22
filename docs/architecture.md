# Architecture

[← Back to the overview](../README.md)

Data flows one way:

```text
Domain (pure)  →  Zustand stores (non-authoritative)  →  hooks  →  thin UI components
```

The domain is plain synchronous TypeScript. It takes state and returns state, with no React, no stores, no I/O and no hidden clock. Everything else in this document follows from that one property.

## The domain

Inside each part of the domain, the folder name says what kind of function a file holds:

| Folder | Holds | Answers |
| --- | --- | --- |
| `rules/` | term and difficulty getters, outcome resolution, legality, tables | "What does the book say about this state?" |
| `commands/` | pure updaters `(state) => state`, usually curried | "What happens when the player presses this?" |
| `lenses/` (character) | invertible `{ get, set }` pairs and view getters | "What does the sheet show, and what do I store when it is edited?" |
| `projections/` (the rest) | state arranged for a screen | "What does this panel render?" |

A file that mixes a rule with its view is split in two, not filed under the larger half.

### Derived values are sums of terms

Every derived number is computed from a list of labelled terms: `melee 4`, `strike 3`, `affliction −2`, `abilities +1`. The value is the sum of the list, and the tooltip shows the list itself, so the two cannot drift apart. ([excerpt](../excerpts/01-rule-terms.ts))

### Lenses edit the base, never the derived value

The sheet lets a player type a new value straight into a derived number. A lens `set` works out how much of the current value comes from modifiers and writes the rest to the stored base. For example, toughness is `floor(0.5 × STR × size multiplier + base)`, so typing a new toughness changes the base and leaves strength and size alone, at every size. ([excerpt](../excerpts/02-inverting-lens.ts))

## The parts of play

Time moves in different sequences, and they meet only through the campaign:

```text
                      campaign
            (roster, parties, clocks, maps, journal)
              ↑           ↑            ↑
        exploration    downtime       scene
          (ETs)         (days)   (actions, reactions,
                                  optional board)

   play/  the skill test and the dice, shared by all, importing none
   bot/   a player: reads the scene's panel, presses its buttons
```

The campaign imports no mode. A fight checks characters out of the roster and back in. Exploration and downtime never import each other or the scene. Combat, chases, scenes with no board and free scenes are all one action sequence, varied by time (rounds with action points, or free) and by space (hex board, no board, or chase distances).

## Every press is data

The write side is a reducer pattern. A command is a pure function from the old state to the new one, and the state is plain, serializable data. Each part of play keeps a registry of its commands, and a press is a record `{ kind, args }`. The registry also says whom each command acts for, so a screen that may not send it is refused before anything runs. ([excerpt](../excerpts/05-command-registry.ts))

Because a press is data, one path serves every source of input:

* a click on this screen,
* a bot, which builds the same records from the same panel a person sees,
* a remote player, whose press travels over WebRTC to the GM's screen and is played there,
* a replay of a recorded session.

### An action in a fight is data too

A strike, a defense or a grapple is a plain record (kind, actor, target, declarations, roll, status) stored in the scene's state, not a procedure. Its consequences land through one reducer for each kind of thing it can touch: characters, grapples, the objects on the floor, and the board's terrain. Each is changed in exactly one place. For characters, the reducer is `(character, action) => character`, and the character's role in the action decides what changes: the actor pays, the defender pays for the reaction, the target takes the damage, and a bystander is untouched.

### The action log is working state

An action is written step by step as it is played (declared, reacted to, rolled, completed), and the rules read it while it is still in play. Actions are keyed by id and link to each other by id: a reaction names the action it answers. Rules follow those links, and a fact that happens to an action along the way is stamped on it when it happens. No rule works out what happened from the order of the entries. The log a player reads is a view assembled from this table.

## State, hooks, components

* **Stores** coordinate and bound re-renders. They hold no rules.
* **The selector hook** runs a caller's selector against the active character *inside* the owning store's selector. A component therefore re-renders when the derived value changes, not when the character object does. ([excerpt](../excerpts/08-selector-hook.tsx))
* **Hooks** are thin adapters, one per concern.
* **Components** are declarative and Tailwind-only. They render projections and call handlers.
* **Storage** is the only persistence boundary: each profile's data in IndexedDB, the game's base content bundled with the site.

## Types and data

Every type is a Zod schema. Loading is deliberately best-effort: arbitrary JSON is parsed through permissive ingest schemas and merged onto a fully defaulted object. The domain is the authoritative interpreter of stored data, so consumers never parse defensively, and old saves always load as the schema grows.

## What holds the line

The boundaries are enforced by `eslint`, and the build fails when one is crossed. ([excerpt](../excerpts/07-eslint-layering.mjs))

1. The domain may not import stores, React or Zustand.
2. Rules, lenses and projections may not import commands or the bot: reading never runs a button.
3. Character and item rules may not form an import cycle.
4. The parts of play meet only through the campaign.
5. Components may not import rules, lenses, projections or commands, so they have to go through a hook.
6. The scene's shared code reaches the chase only through a short, listed set of crossing points.
7. The scene's rule folders form a stack, and each reads only the folders below it.

One convention covers what lint cannot: **no component performs arithmetic on a domain number.** If a component needs `a + b` over game data, the domain owes it a getter. A component reading a raw characteristic like `STR` is the sign that a rule is about to leak into the UI.

## Bots

A bot is a player, not part of the rules. It gathers only what a player in its seat could know, and it decides by building the same command records a person's clicks build. It can only do what the panel shows as open, so it cannot break a rule the UI would refuse. Since the domain already answers "what may be done now?" with the open actions on the panel, the natural next step is bots driven by language models, with the panel as their tool list: the domain stays the rules authority, and the model supplies only the judgment about what to try.
