// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: app/domain/character/lenses/lens-inversion.test.ts (trimmed).
//
// What it shows: an invariant looped over the registries that declare the
// family. A lens added later is covered without anyone writing a test for it.

import { describe, it, expect } from 'vitest'
import {
  skillLenses, characteristicLenses, movementLenses, senseLenses, miscLenses,
  skillTermGetters, characteristicTermGetters, sumTerms,
} from './index'
import { makeCampaignCharacter, makeCharacter } from '../../factories'
import type { CampaignCharacter, Character, Characteristics, Movement, Senses, Skills } from '../../types'

// The core architectural promise of the domain layer: a lens `set(c, v)` writes
// through the modifiers to the stored *base* so that reading the same lens back
// returns exactly `v`. If this holds, the UI can bind two-way to a derived value
// and trust the round-trip. These tests are the proof of that claim.
//
// The subject deliberately carries non-trivial base values everywhere, so a
// broken inversion cannot accidentally pass by echoing an unchanged number.
function subject() {
  return makeCharacter({
    size: 3,
    TGH: 0,
    abilities: { sprinter: { value: 1 }, 'keen-eyes': { value: 1 }, tail: { value: 1 } },
    trainables: {
      STR: { value: 12 }, AGI: { value: 11 }, STA: { value: 13 },
      CON: { value: 4 }, INT: { value: 3 }, SPI: { value: 2 }, DEX: { value: 5 },
      melee: { value: 2 }, ranged: { value: 1 }, awareness: { value: 3 },
      // ... every trainable given a non-zero base
    },
  })
}

const TARGET = 7

describe('lens inversion — skills', () => {
  it.each(Object.keys(skillLenses) as (keyof Skills)[])('set → get round-trips for "%s"', (skill) => {
    const lens = skillLenses[skill]
    expect(lens.get(lens.set(subject(), TARGET))).toBe(TARGET)
  })
})

describe('lens inversion — characteristics', () => {
  it.each(Object.keys(characteristicLenses) as (keyof Characteristics)[])('set → get round-trips for "%s"', (name) => {
    const lens = characteristicLenses[name]
    expect(lens.get(lens.set(subject(), TARGET))).toBe(TARGET)
  })
})

describe('lens inversion — movement', () => {
  it.each(Object.keys(movementLenses) as (keyof Movement)[])(
    'set → get round-trips for "%s"',
    (name) => {
      const lens = movementLenses[name]
      expect(lens.get(lens.set(subject(), TARGET))).toBe(TARGET)
    },
  )
})

describe('lens inversion — misc', () => {
  it.each(Object.keys(miscLenses) as (keyof typeof miscLenses)[])(
    'set → get round-trips for "%s"',
    (name) => {
      const lens = miscLenses[name]
      expect(lens.get(lens.set(subject(), TARGET))).toBe(TARGET)
    },
  )
})

describe('lens inversion — senses', () => {
  const senses = Object.keys(senseLenses) as (keyof Senses)[]

  it.each(senses)('the numeric lenses of "%s" round-trip', (sense) => {
    for (const field of ['rangePenalty', 'penalty', 'bonus', 'range'] as const) {
      const lens = senseLenses[sense][field]
      expect(lens.get(lens.set(subject(), TARGET))).toBe(TARGET)
    }
  })

  it.each(senses)('the boolean lenses of "%s" round-trip both ways', (sense) => {
    for (const field of ['active', 'reactive', 'hasSense', 'partial'] as const) {
      const lens = senseLenses[sense][field]
      for (const value of [true, false]) {
        expect(lens.get(lens.set(subject(), value))).toBe(value)
      }
    }
  })
})

// The other half of the same promise: every derived value is the sum of the
// terms the sheet shows as its breakdown, so the tooltip and the number can
// never drift apart. Held against a subject carrying modifiers from every
// direction — size, gear, injury, afflictions and abilities — so a term that is
// silently dropped shows up as a difference.
function afflicted(): CampaignCharacter {
  const base = makeCampaignCharacter({})
  return {
    ...base,
    trainables: subject().trainables,
    abilities: subject().abilities,
    size: 5,
    hasHelm: 1,
    hasGauntlets: 1,
    afflictions: ['offuscated', 'confused'],
    injuries: { ...base.injuries, injuryLevel: 25 },
  }
}

describe('breakdown terms sum to the derived value', () => {
  const subjects: [string, Character][] = [['base', subject()], ['afflicted', afflicted()]]

  it.each(Object.keys(skillLenses) as (keyof Skills)[])('"%s" agrees with its terms', (skill) => {
    for (const [, c] of subjects) {
      expect(sumTerms(skillTermGetters[skill](c))).toBe(skillLenses[skill].get(c))
    }
  })

  it.each(Object.keys(characteristicTermGetters) as (keyof Characteristics)[])(
    '"%s" agrees with its terms',
    (name) => {
      for (const [, c] of subjects) {
        expect(sumTerms(characteristicTermGetters[name]!(c))).toBe(characteristicLenses[name].get(c))
      }
    },
  )
})
