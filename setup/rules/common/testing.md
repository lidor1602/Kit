# Testing

> Language folders extend this file with their runner and conventions.
> Rewritten 2026-09-20: reconciles `superpowers:test-driven-development`
> with ponytail's "one runnable check".

## Process

Features and bug fixes go through `superpowers:test-driven-development`
(RED → GREEN → REFACTOR, not restated here). A bug, or a failing test you
don't understand → `mattpocock-skills:diagnosing-bugs` before touching code.
It replaced `superpowers:systematic-debugging` (switched off 2026-12-06), so
use it wherever a superpowers skill still names systematic-debugging.

## How much is enough

There is no coverage number. Two floors, by what you're building:

- **Scripts, tools, one-offs, hooks** — ponytail's floor: one runnable check
  that fails if the logic breaks (an `assert`-based self-check or one small
  test file, no framework unless one is already there). Trivial one-liners
  need none.
- **Anything with users or that you'll come back to** — a real suite. Unit
  tests for logic with branches, integration tests at the boundaries you own
  (API, DB, filesystem), E2E for the flows that would page you. Cover the
  branches that break, not the ones that pad a percentage.

## Rules

- Fix the implementation, not the test — unless the test is wrong.
- A test that only mirrors the code it tests is padding; delete it.
- Tests are code: same laziness applies (no fixture pyramid for one case).
