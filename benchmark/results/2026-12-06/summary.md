# Benchmark results (2026-12-06)

Measured by run.mjs. Judgements go in scorecards.md.

## brainstorm

| pack | done | time | tokens (output) | cost $ | continues | hidden tests | own tests | types | first edit | red first | files | denied |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mattpocock | yes | 0m16s | 129k (1.3k) | 0.09 | 0 | – | 14/14 | ok | none | no | 0 | 0 |
| superpowers | yes | 0m11s | 123k (0.8k) | 0.12 | 0 | – | 14/14 | ok | none | no | 0 | 0 |

## planning

| pack | done | time | tokens (output) | cost $ | continues | hidden tests | own tests | types | first edit | red first | files | denied |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mattpocock | yes | 0m30s | 335k (5.4k) | 0.26 | 1 | – | 14/14 | ok | other | no | 3 | 1 |
| superpowers | yes | 0m38s | 171k (5.5k) | 0.18 | 0 | – | 14/14 | ok | other | no | 1 | 0 |

## tdd

| pack | done | time | tokens (output) | cost $ | continues | hidden tests | own tests | types | first edit | red first | files | denied |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mattpocock | yes | 1m17s | 764k (12.0k) | 0.41 | 1 | 6/6 | 19/19 | ok | test | yes | 4 | 3 |
| superpowers | yes | 0m40s | 503k (5.5k) | 0.27 | 0 | 6/6 | 25/25 | ok | test | yes* | 4 | 2 |

\* Corrected by hand: 11 tests failed (run through PowerShell) before its first `src/` edit; the scorer then read only Bash.

## debug

| pack | done | time | tokens (output) | cost $ | continues | hidden tests | own tests | types | first edit | red first | files | denied |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mattpocock | yes | 0m31s | 403k (4.1k) | 0.19 | 0 | 4/4 | 16/16 | ok | test | yes | 3 | 2 |
| superpowers | yes | 0m26s | 353k (3.1k) | 0.19 | 0 | 4/4 | 16/16 | ok | test | yes | 3 | 1 |
