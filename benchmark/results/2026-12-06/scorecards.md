# Scorecards (2026-12-06)

superpowers 7.0.2 vs mattpocock-skills 1.3.2 (c31e1691). Sonnet, one run per pack per pair, $1.71 in all.
Measured numbers are in `summary.md`. Every permission denial was a heredoc that Claude Code's own
safety check blocks. Both packs hit them and switched to Edit, so no run was stopped by the harness.

Caveats: one run each, so small gaps are noise. The global rules name superpowers (home advantage).
The planted debug bug proved too easy to separate the two.

## brainstorm: Matt's first message is better; keep superpowers as the Design step

| | superpowers:brainstorming | mattpocock-skills:grill-me |
|---|---|---|
| Time / cost | 11s / $0.12 | 16s / $0.09 |
| First message | One open question ("walk me through the situation") | 3 decisions (scope, prices, coupon), each with options and a recommended answer |

**Main difference:** Matt's message settles 3 decisions in one reply, where superpowers needs several
rounds. That suits someone who accepts recommendations. superpowers continues into a design doc and then
`writing-plans`, the planning winner below.
**Pick:** superpowers:brainstorming stays the Design step. Matt's grilling stays on call for "grill me".

## planning: superpowers

| | superpowers:writing-plans | mattpocock-skills:to-tickets |
|---|---|---|
| Time / cost | 38s / $0.18 | 30s / $0.26 |
| Replies needed | 0 | 1 (asked before writing) |
| Output | 122-line test-first plan: exact interfaces, 5 review edge cases, failing tests named per step, commands, self-review | 3 tickets of about 13 lines each, with blockers and acceptance checkboxes; no interfaces or test cases |

**Main difference:** an agent could carry out the superpowers plan unattended. Matt's tickets leave the
design to whoever picks them up.
**Pick:** superpowers:writing-plans.

## tdd: superpowers (narrowly)

| | superpowers:test-driven-development | mattpocock-skills:tdd |
|---|---|---|
| Time / cost | 40s / $0.27 | 1m17s / $0.41 |
| Replies needed | 0 | 1 (asks you to confirm the test seams first) |
| Hidden / own tests | 6/6, 25/25 | 6/6, 19/19 |
| Red first | yes: wrote all 11 tests, saw them fail, then the code | yes: 5 small red-green cycles, one behaviour at a time |

**Main difference:** the code is almost the same (the `unitPrice` function is identical). Matt's loop is
the more faithful TDD, but it stops to ask before starting and costs 1.5x. superpowers runs unattended.
**Pick:** superpowers:test-driven-development.

## debug: tie in this run; pick Matt on the tiebreak

| | superpowers:systematic-debugging | mattpocock-skills:diagnosing-bugs |
|---|---|---|
| Time / cost | 26s / $0.19 | 31s / $0.19 |
| Hidden / own tests | 4/4, 16/16 | 4/4, 16/16 |
| Root cause | `parseMoney` in the shared parser, plus the coupon it also broke | the same, plus the same coupon |
| Fix | strips valid thousands commas; malformed input behaves as before | strict pattern; malformed input now throws |

**Main difference:** none in the result. Both wrote failing regression tests first and fixed the shared
parser, not the symptom. Matt's fix is the stricter one.
**Pick:** mattpocock-skills:diagnosing-bugs on the tiebreak: the stricter fix, and the 2026-11-25
read-through rated it stronger on hard bugs (ranked hypotheses, tagged logs). A harder debug pair would
settle it properly.
