# Development Workflow

> Extends [git-workflow.md](./git-workflow.md). One named tool per step; nothing
> here restates what that tool already says. Rewritten 2026-09-20 to fit
> ponytail (installed via Kit) instead of fighting it.

## Precedence

These rules > ponytail > any other skill. Where a rule here overlaps ponytail,
it was written to resolve the overlap — follow the rule and don't re-litigate.

Ponytail is the default for the shape of code. `mattpocock-skills:improve-codebase-architecture`
argues the other way (deeper modules, more structure), so it runs only when the user asks for it
by name; never start it, or suggest it, on your own (user decision 2026-12-06).

`mattpocock-skills:grilling` runs only when the user asks for it by name (`/grill-me`, `/grilling`,
"grill me"), or when a skill the user started calls it (grill-with-docs, triage, wayfinder,
improve-codebase-architecture). Never start it on your own; brainstorming is `superpowers:brainstorming`.

Design skills (user decision 2026-12-07, Phase 4): `frontend-design` is the default for new UI.
`unslop` redesigns existing UI, and runs only when the user asks for it ("unslop this").
`hallmark` runs only as `audit` (report-only, changes no project files), and only when the user
asks; never its build, redesign or polish, even when the audit offers one. Its rule codes ("46a")
are defined in `~/.claude/skills/hallmark/references/gates.md`.

## The pipeline

1. **Design** — `superpowers:brainstorming`. Ponytail's first rung ("does this
   need to exist?") is answered here, once, not re-asked at every file. Only
   an *architectural* classification gets a spec + `superpowers:writing-plans`;
   bounded work gets a few sentences in chat. No PRD / architecture /
   tech-doc set by default.
2. **Research** — inside-out. The codebase, the stdlib, and installed
   dependencies first (ponytail's ladder). Reach outward (Context7,
   `gh search`, Exa, a package registry) only for an unfamiliar API, or when
   the ladder lands on "add a dependency" — then check the registry before
   hand-rolling.
3. **Write** — ponytail is active and governs *what* gets written. Not
   restated here.
4. **Test** — `superpowers:test-driven-development`. What "enough" means is
   in [testing.md](./testing.md).
5. **Tighten** — `/simplify` on the diff (finds *and applies* reuse /
   simplification / altitude fixes). `ponytail-review` is for someone else's
   diff and `/ponytail-audit` for a whole repo — neither is the per-change pass.
6. **Review** — `code-reviewer` agent (see [agents.md](./agents.md)). Fix
   CRITICAL and HIGH before moving on.
7. **Commit** — [git-workflow.md](./git-workflow.md).
