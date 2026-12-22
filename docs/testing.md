# Testing

[← Back to the overview](../README.md)

The suite is a filter, not a coverage target. Every test has to answer one question:

> **Where does the expected value come from?**

* If it comes from the code under test, the test is rejected. It is a change-detector: it fails on every intentional edit and passes on every transcription error, so it costs edits and buys nothing.
* If it comes from somewhere independent of the implementation, the test is admitted, in one of two forms.

## What is admitted

**1. Invariants, looped over whatever declares the family.** A property someone decided must hold (the rulebook, an architectural promise, a stated convention), checked over every member of a registry rather than one hand-picked example. A member added later inherits the check without anyone remembering to write a test, so it is the only kind of test that covers code not yet written.

Examples from the real suite:

* Every lens round-trips: `get(set(c, v)) === v` for every skill, characteristic, movement and sense. ([excerpt](../excerpts/03-lens-inversion.test.ts))
* Every derived value equals the sum of the terms its tooltip shows.
* Every command in the app leaves the state it was handed untouched, run against a deep-frozen subject. A new command fails the suite until it is given a case. ([excerpt](../excerpts/06-command-purity.test.ts))

**2. Shape and contract at a real boundary.** Where a value changes representation (parsed from untyped JSON, written to storage, sent over the wire), the test asserts its form, never its content: every input yields something valid, parsing twice changes nothing, and the value round-trips.

## What is rejected

Mirror tests, snapshots of derived output, properties read off the implementation, tests of what a type already guarantees (the annotation is added instead), component tests, anything that needs a mock, and tests written to raise coverage.

Registry completeness is held by types, not tests: `Record<keyof Skills, Lens<Character, number>>` will not compile if a skill has no lens.

## Numbers

* **4,235 tests in 102 files**, run in about ten seconds in plain Node, with no DOM and no mocks.
* The fuzzer and the slow tests run separately, so the everyday suite stays fast.

## The board fuzzer

The fuzzer is a player who presses whatever there is to press, in no order: every click the board takes and every button the panels dispatch. It plays fights of several characters on ground painted with the same brushes a player holds, including duels, crowds, chases and tables that roll their own dice. It runs through the real stores, not a test double.

After every press it asserts what the architecture promises of *any* session:

* nothing throws,
* the state is one the schema accepts, and it round-trips through storage and through the network diff,
* the board is never drawn inconsistent with the characters on it,
* a click the view calls closed changes nothing.

Every session is recorded as its seed, its starting state, the commands it sent and the dice each drew. A failure names its seed and can be replayed one step at a time, which works only because the state and every press are plain data.
