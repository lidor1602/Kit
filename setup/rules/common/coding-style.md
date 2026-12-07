# Coding Style

## Immutability (CRITICAL)

ALWAYS create new objects, NEVER mutate existing ones:

```
// Pseudocode
WRONG:  modify(original, field, value) → changes original in-place
CORRECT: update(original, field, value) → returns new copy with change
```

Rationale: Immutable data prevents hidden side effects, makes debugging easier, and enables safe concurrency.

## File Organization

Fewest files that stay focused (reconciled with ponytail, 2026-09-20):
- Split when a file passes ~400 lines or holds two unrelated things; 800 is the hard cap
- Never one file per function, never a file "for later"
- Organize by feature/domain, not by type

## Errors and Boundaries

Handle errors where they can be *acted on*, not at every layer:
- Trust boundaries (user input, external APIs, files, env) and anywhere data can be lost: validate, fail fast with a clear message, never trust external data — schema-based where one is available
- Everywhere else: let the error propagate to the layer that can do something about it; no try/catch that only re-throws
- Never swallow silently. UI-facing: a user-friendly message. Server-side: log the context.

These are the carve-outs ponytail itself refuses to simplify away; they are the floor, not a style.

## Code Quality Checklist

Before marking work complete:
- [ ] Code is readable and well-named
- [ ] Functions are small (<50 lines)
- [ ] Files are focused (<800 lines)
- [ ] No deep nesting (>4 levels)
- [ ] Proper error handling
- [ ] No hardcoded values (use constants or config)
- [ ] No mutation (immutable patterns used)
