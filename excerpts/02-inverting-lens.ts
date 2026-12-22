// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: app/domain/character/lenses/factories.ts and lenses/index.ts (trimmed).
//
// What it shows: a lens is a { get, set } pair over a character. `get` is the
// rule (a derived value). `set` takes the value the player typed, works out
// how much of the current value comes from modifiers, and writes the rest to
// the stored base. The derived value is never stored, so it cannot go stale.
//
// The registries are typed as Record<keyof Skills, ...>, so a skill added to
// the schema without a lens does not compile.

// ---- app/domain/character/lenses/factories.ts -----------------------------

export function makeInvertingSetter<T extends Character>(
  getter: (c: T) => number,
  readBase: (c: T) => number,
  writeBase: (c: T, base: number) => T,
): (subject: T, value: number) => T {
  return (subject: T, value: number): T => {
    const modifiers = getter(subject) - readBase(subject);
    return writeBase(subject, value - modifiers);
  };
}

type CreatureNumber = 'size' | 'height' | 'TGH' | 'attributeBalanceBase'

export function makeInvertingLens<T extends Character> (
  propertyName: CreatureNumber,
  getter: (c: T) => number,
  setter?: (c: T, value: number) => T): Lens<T, number> {
  const baseLens = makePropLens<T, CreatureNumber>(propertyName);
  return {
    get: getter,
    set: setter ?? makeInvertingSetter(getter, baseLens.get, baseLens.set)
  };
}

export function makeTrainableValueLens<T extends Character>(
  trainableName: keyof Trainables,
  getter: (c: T) => number,
  setter?: (c: T, value: number) => T
): Lens<T, number> {
  const baseLens = composeLens(
    makePropLens<T, 'trainables'>('trainables'),
    makePropLens<Trainables, keyof Trainables>(trainableName),
    makePropLens<Trainable, 'value'>('value')
  );

  return {
    get: getter,
    set: setter ?? makeInvertingSetter(getter, baseLens.get, baseLens.set)
  };
}

// ---- app/domain/character/lenses/index.ts ---------------------------------

export const skillLenses: Record<keyof Skills, Lens<Character, number>> = {
  strike: makeTrainableValueLens("strike", getStrike),
  accuracy: makeTrainableValueLens("accuracy", getAccuracy),
  defend: makeTrainableValueLens("defend", getDefend),
  reflex: makeTrainableValueLens("reflex", getReflex),
  // ... one entry for each of the twenty skills
};

export const miscLenses = {
  size: makeInvertingLens("size", getSize),
  height: makeInvertingLens("height", (c) => c.height),
  // Toughness is floor(0.5 * STR * size multiplier + base): typing a new
  // toughness on the sheet changes only the base.
  TGH: makeInvertingLens("TGH", getTGH),
  // ...
};
