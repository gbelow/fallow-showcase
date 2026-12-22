// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: app/domain/character/rules/terms.ts, skills.ts and misc.ts (trimmed).
//
// What it shows: a derived value is the sum of a list of labelled terms. The
// sheet shows the sum and the tooltip shows the list, so the two can never
// disagree. Rules cite the rulebook section they encode.

// ---- app/domain/character/rules/terms.ts ----------------------------------

export type Term = { label: string; value: number }

export const sumTerms = (terms: Term[]): number => terms.reduce((s, t) => s + t.value, 0)

// Terms as the rest of a sum, each led by its sign: " + 5 Strike − 2 dark".
export const addUpTerms = (terms: Term[]): string => terms.map((t) => ` ${t.value < 0 ? '−' : '+'} ${Math.abs(t.value)} ${t.label}`).join('')

// A thrown die and the terms of the skill it was added to, as one sum: the
// terms where the roll kept them, else the skill as one term under `label`
// (a roll stored before it kept its terms).
export const describeThrow = (die: number, skill: number, skillTerms: Term[], label: string, score: number): string =>
  `die ${die}${addUpTerms(skillTerms.length > 0 ? skillTerms : [{ label, value: skill }])} = ${score}`

// Everything a breakdown can show — the labels, the numbers and their order.
// Used to gate a re-render on the breakdown itself rather than on its sum, which
// two offsetting modifiers or a renamed term leave unmoved.
export const termsDigest = (terms: Term[]): string =>
  terms.map((t) => `${t.label}:${t.value}`).join('|')

// ---- app/domain/character/rules/skills.ts ---------------------------------

export function getStrikeTerms(c: Character): Term[] {
  return [
    { label: 'melee', value: getMelee(c) },
    { label: 'strike', value: skill(c, 'strike').value },
    { label: 'affliction', value: -getAfflictionPenalty(c, 'strike') },
    { label: 'abilities', value: getBuffBonus(c, 'skill:strike') },
  ]
}
export function getStrike(c: Character) {
  return sumTerms(getStrikeTerms(c))
}

export function getAccuracyTerms(c: Character): Term[] {
  return [
    { label: 'ranged', value: getRanged(c) },
    { label: 'gear', value: -3 * c.hasGauntlets },
    { label: 'accuracy', value: skill(c, 'accuracy').value },
    { label: 'affliction', value: -getAfflictionPenalty(c, 'accuracy') },
    { label: 'abilities', value: getBuffBonus(c, 'skill:accuracy') },
  ]
}
export function getAccuracy(c: Character) {
  return sumTerms(getAccuracyTerms(c))
}

// ---- app/domain/character/rules/misc.ts -----------------------------------

// combat.tex "Afflictions" excludes TGH from the injury penalty, so this reads
// the unpenalized STR base.
export const getTGH = (c: Character) => Math.floor(0.5 * getSTRBase(c) * getDM(c) + c.TGH)
