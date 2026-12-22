// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: eslint.config.mjs (trimmed to four of the seven boundary rules).
//
// What it shows: the layering is not a convention people have to remember.
// Each boundary is a lint rule whose message says where the code should go
// instead, and `pnpm lint` fails when one is crossed.

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),

  // ── Architectural boundaries ──────────────────────────────────────────────
  // The project's one non-negotiable rule is that the pure domain owns all game
  // rules and React only renders them. These rules make that boundary
  // mechanical instead of a convention people have to remember.

  // 1. The domain must not depend on React or on the state layer. Data flows
  //    domain -> stores -> hooks -> UI; a domain module importing a store (even
  //    for a type) inverts that arrow and lets Zustand define the domain's shape.
  {
    files: ["app/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            group: ["**/stores/*", "**/stores/**", "react", "react-dom", "zustand", "zustand/**"],
            message:
              "The domain layer is pure and React-free. Data flows domain -> stores -> hooks -> UI, so the domain must define its own types and never import from app/stores or React. If a store needs a shape, declare it in the domain and have the store import it.",
          },
        ],
      }],
    },
  },

  // 2. The read side of the domain must not call the write side. Rules,
  //    lenses and projections answer questions about a state; commands change
  //    one. A rule that runs a command to see what would happen has its answer
  //    defined by the button, so the command should call the rule instead.
  {
    files: ["app/domain/*/rules/**/*.ts", "app/domain/*/lenses/**/*.ts", "app/domain/*/projections/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            group: ["**/commands", "**/commands/**", "**/bot", "**/bot/**"],
            allowTypeImports: true,
            message:
              "Rules, lenses and projections are the read side and import nothing from commands or the bot. Move what the command computes into a rule and have the command call it.",
          },
        ],
      }],
    },
  },

  // 4. The parts of play meet only through the campaign. Each mode runs its
  //    own sequence (the scene its rounds, exploration its ETs, downtime its
  //    days) over the campaign's characters, clock and places, so a mode may
  //    read and move the campaign but never another mode, and the campaign
  //    knows no mode. The skill test and the dice (domain/play) are shared by
  //    every part and import none of them.
  {
    files: ["app/domain/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "import/no-restricted-paths": ["error", {
        zones: [
          { target: "./app/domain/campaign", from: ["./app/domain/exploration", "./app/domain/downtime", "./app/domain/scene", "./app/domain/bot"], message: "The campaign knows no mode: a mode reads and moves the campaign, never the other way round. Handing characters to a scene and back is the scene's command." },
          { target: "./app/domain/exploration", from: "./app/domain/scene", message: "Exploration and the scene meet only through the campaign (check-out and check-in). Shared play rules belong in app/domain/play." },
          { target: "./app/domain/scene", from: "./app/domain/exploration", message: "The scene and exploration meet only through the campaign." },
          { target: "./app/domain/downtime", from: ["./app/domain/exploration", "./app/domain/scene", "./app/domain/bot"], message: "Downtime meets the other parts of play only through the campaign. Shared rules belong in app/domain/play or the character." },
          { target: ["./app/domain/exploration", "./app/domain/scene"], from: "./app/domain/downtime", message: "Downtime meets the other parts of play only through the campaign." },
          { target: "./app/domain/play", from: ["./app/domain/scene", "./app/domain/campaign", "./app/domain/exploration", "./app/domain/downtime", "./app/domain/bot"], message: "The skill test and the dice are shared by every part of play and import none of them." },
        ],
      }],
    },
  },

  // 5. Components must not reach into the rule-bearing halves of the domain, nor
  //    into the state layer. Rules, lenses, projections and commands ARE the
  //    game rules, and so is every constant in tables.ts; a component that
  //    imports one is one step away from reimplementing it inline (which is how
  //    the armor tier table, the STA regen formula and the weapon STR-mod
  //    duplicate all got into JSX).
  //    Stores are barred for the other half of the same flow: domain -> stores
  //    -> hooks -> UI only holds if the UI enters at the hook. Inert modules
  //    (types, lists, factories, utils, dice) stay allowed.
  {
    files: ["app/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            group: [
              "**/domain/*/rules", "**/domain/*/rules/**",
              "**/domain/*/lenses", "**/domain/*/lenses/**",
              "**/domain/*/projections", "**/domain/*/projections/**",
              "**/domain/*/commands", "**/domain/*/commands/**",
              "**/domain/bot", "**/domain/bot/**",
            ],
            allowTypeImports: true,
            message:
              "Components render domain projections; they do not import rules, lenses, projections or commands. Add the getter or command in app/domain, expose it through a hook in app/hooks, and call the hook. (Type-only imports are fine: use `import type`.)",
          },
          {
            group: ["**/domain/tables"],
            allowTypeImports: true,
            message:
              "tables.ts holds rule data — costs, thresholds, modifiers. A component that indexes it is rendering a rule the domain should have projected: add a view getter beside the table and expose it through a hook.",
          },
          {
            group: ["**/stores/*", "**/stores/**"],
            allowTypeImports: true,
            message:
              "Components do not talk to Zustand directly. Data flows domain -> stores -> hooks -> UI, so add an adapter in app/hooks and call that instead.",
          },
        ],
      }],
    },
  },

  // 3, 6 and 7 (not shown): no import cycle between character and item rules;
  // the scene's shared code reaches the chase only through a listed set of
  // crossing points; the scene's rule folders form a stack, each reading only
  // the folders below it, with the allowed exceptions named one by one.
];

export default eslintConfig;
