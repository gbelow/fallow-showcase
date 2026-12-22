# Code excerpts

[← Back to the overview](../README.md)

These files are copied from the private repository, trimmed where marked with `// ...`. They are not runnable on their own, because their imports point into code that is not published here. Each file starts with where it comes from and what it shows.

| File | What it shows |
| --- | --- |
| [`01-rule-terms.ts`](01-rule-terms.ts) | Derived values as sums of labelled terms; rules citing the rulebook |
| [`02-inverting-lens.ts`](02-inverting-lens.ts) | Lenses whose setter writes the stored base through every modifier; registries typed for completeness |
| [`03-lens-inversion.test.ts`](03-lens-inversion.test.ts) | The round-trip invariant, looped over every lens, and the terms-sum invariant |
| [`04-command.ts`](04-command.ts) | A command as a pure, curried updater |
| [`05-command-registry.ts`](05-command-registry.ts) | Presses as typed data, with who may send them |
| [`06-command-purity.test.ts`](06-command-purity.test.ts) | Every command run against a deep-frozen state; new commands fail until covered |
| [`07-eslint-layering.mjs`](07-eslint-layering.mjs) | The architectural boundaries as lint rules |
| [`08-selector-hook.tsx`](08-selector-hook.tsx) | Hooks that select derived values inside the store and send commands as data |

All rights reserved. Shown for reading.
