// Excerpt from the private repository, shown for reading (not runnable on its own).
// From: app/hooks/useActiveCharacterSelector.tsx and useCharacteristicLens.tsx (trimmed).
//
// What it shows: how the UI reads the domain without owning any of it. The
// selector runs a domain getter inside the store's own selector, so a
// component re-renders when the derived number changes, not whenever the
// character object does. The setter sends a command as data; it never
// computes anything.

// ---- app/hooks/useActiveCharacterSelector.tsx -----------------------------

// Read side: select a derived value off the active character *inside* the
// Zustand selector, so the store gates re-renders on the computed output
// (Object.is by default) rather than on the whole-character reference. This is
// what stops a one-field mutation from re-rendering every subscriber: only
// changed outputs trigger a render.
//
// The edit tab's character, the creation tab's draft (read as the character it
// makes), the race tab's race being made, the party's active character and the
// fight's each live in their own store. All five are
// subscribed unconditionally (no conditional hook calls), but only the one
// that owns the active tab (TAB_OWNER) runs `sel` — an idle store's selector short-circuits to a
// constant null, so it allocates nothing and forces no
// render. `sel` therefore runs exactly once per render, against exactly one
// character, which is what lets a caller pass a useShallow-wrapped selector for
// non-primitive results: a single wrapper holds one memo cache, and only one
// store ever drives it.
export function useActiveCharacterSelector<T>(
  sel: (c: Character, fight: SeenScene | null) => T,
): T | null {
  const tabOwner = TAB_OWNER[useAppStore((s) => s.selectedGameTab)];
  const owner = useHidden() ? null : tabOwner;
  const vals = {
    character: useCharacterStore((s) => (owner === "character" ? sel(s.character, null) : null)),
    creation: useCreationStore((s) => (owner === "creation" ? sel(createdOf(s.draft), null) : null)),
    race: useRaceStore((s) => (owner === "race" ? sel(s.race, null) : null)),
    campaign: useCampaignStore((s) => {
      const c = owner === "campaign" ? getActiveCharacter(s) : null;
      return c ? sel(c, null) : null;
    }),
    combat: usePickedFight((s, picked) => {
      const c = owner === "combat" && picked ? s.characters[picked] ?? null : null;
      return c ? sel(c, pickedIn(s, picked)) : null;
    }),
  };
  return owner ? vals[owner] : null;
}

// ---- app/hooks/useCharacteristicLens.tsx ----------------------------------

export function useCharacteristicLens(characteristicName: keyof Characteristics) {
  const lens = characteristicLenses[characteristicName];
  const update = useActiveCharacterUpdate();

  // Select the derived value INSIDE the store selector so re-renders are gated
  // on the computed output (Object.is), not the whole-character reference.
  const value = useActiveCharacterSelector((c: Character) => lens.get(c)) ?? 0;

  // Per-term breakdown (only derived characteristics like STR/AGI/STA have one),
  // gated on a digest of the terms — see useSkillLens.
  const terms: Term[] =
    useActiveCharacterDerived((c: Character) => characteristicTermGetters[characteristicName]?.(c) ?? [], termsDigest) ?? [];

  const setValue = (newValue: number) => {
    update({ kind: 'setCharacteristic', args: [characteristicName, newValue] });
  };

  return [value, setValue, terms, termsView(terms)] as const;
}
