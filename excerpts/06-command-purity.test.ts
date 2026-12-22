// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: app/domain/command-purity.test.ts (trimmed; the file holds a case for
// every command in the app, about 800 lines).
//
// What it shows: the property the whole state layer rests on, checked for
// every command. The subject is deep frozen, so a command that mutates it
// throws. A second test reads the command modules' exports, so a new command
// fails the suite until someone gives it a case.

import { describe, it, expect } from 'vitest'
import * as characterCommands from './character/commands'
import * as itemCommands from './item/commands'
// ... every other command module of the app

// Every command in the domain is a pure updater — `(subject) => subject` — and
// the subject it is handed comes back untouched. That is the property the whole
// state layer rests on: a store can keep the previous value, compare by
// reference, and re-render exactly what changed.
//
// The subject is deep frozen, so a command that writes through to it throws
// (modules are strict) instead of quietly succeeding, and the pristine clone
// catches any write the freeze cannot reach.

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const inner of Object.values(value)) deepFreeze(inner)
  }
  return value
}

// One case per command, keyed by its export name. Two examples of about 375:

// The subject holds a strike committed by `a` at `b`, with `b`'s evade in
// answer, so every phase has something to act on; the commands that need the
// fight in another phase are run on a frozen state one command along.
const combatCases: Record<string, (s: SceneState) => unknown> = {
  nextRound: combatCommands.nextRound(() => 0),
  skipMorale: (s) => combatCommands.skipMorale('a')(deepFreeze({ ...s, roundStep: 'morale', morale: [{ id: 'a', roll: null, optional: true }] })),
  // ...
}

describe('commands are pure updaters', () => {
  it.each(Object.entries({ ...characterCases, ...itemCases }))('%s leaves its character alone', (_name, run) => {
    const subject = characterSubject()
    const pristine = structuredClone(subject)
    run(deepFreeze(subject))
    expect(subject).toEqual(pristine)
  })

  it.each(Object.entries(combatCases))('%s leaves its combat state alone', (_name, run) => {
    const subject = combatSubject()
    const pristine = structuredClone(subject)
    run(deepFreeze(subject))
    expect(subject).toEqual(pristine)
  })

  // ... the same for creation drafts, collections, maps, events, campaigns,
  // exploration and downtime
})

// The point of keying the cases by export name: a command added to one of the
// command modules inherits the purity check, and fails here until it is given
// a subject to run against.
describe('every command is covered', () => {
  it.each([
    ['character', characterCommands, characterCases],
    ['item', itemCommands, itemCases],
    ['combat', combatCommands, combatCases],
    ['campaign', campaignCommands, campaignCases],
    ['exploration', explorationCommands, explorationCases],
    ['downtime', downtimeCommands, downtimeCases],
    ['map', mapModule, mapCases],
    ['event', eventModule, eventCases],
    ['collection', collectionsModule, collectionCases],
    ['creation', creationCommands, creationCases],
  ] as const)('%s commands all have a purity case', (_family, module, cases) => {
    const uncovered = Object.entries(module)
      .filter(([name, value]) => typeof value === 'function' && !(name in cases) && !NOT_UPDATERS.has(name))
      .map(([name]) => name)
    expect(uncovered).toEqual([])
  })
})
