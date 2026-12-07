# Patterns

> The language folders extend this file with catalogs of idioms and patterns
> available in that language. This file says *when* to reach for one.
> Rewritten 2026-09-20 to stop prescribing abstractions ponytail forbids.

## Patterns are tools, not mandates

Reach for a pattern when the ladder lands there — a second implementation
actually exists, a boundary needs a seam for testing, the framework expects
it. Never pre-build one: no interface with one implementation, no response
envelope for one endpoint, no repository for one table, no service layer
that only delegates. That is ponytail's rule and it wins over any catalog
entry below this file.

Language idioms (RAII, context managers, newtype, value types, protocols)
are not "patterns" in this sense — they are the language's own stdlib-first
move. Use them freely.

## New projects

Start from the framework's own template (`npm create`, `cargo generate`,
`django-admin startproject`, the vendor CLI) rather than hand-scaffolding —
that *is* the lazy path. Pick the official one; no agent bake-off to choose.
