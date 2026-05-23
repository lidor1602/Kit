# Thresholds

Defaults for the GitHub-metadata sub-check in Stage 1 (security). The user can
override any of these by editing this file.

| Metric | Default | Failure severity |
|--------|---------|------------------|
| Minimum stars (warn) | 500 | ⚠️ Warn |
| Minimum stars (block) | 100 | ❌ Block |
| Minimum age days (warn) | 14 | ⚠️ Warn |
| Minimum age days (block) | 1 | ❌ Block |
| Maximum days since last push (stale) | 365 | ⚠️ Warn |
| Archived repo | — | ⚠️ Warn |
| No license / missing license | — | ⚠️ Warn |

## How to override

Just edit the values above. The `arsenal-add` skill reads this file at runtime.

## Rationale

- **500 stars / warn, 100 / block** — 100 is the floor for "this exists in the
  wild and is plausibly real". 500 is the line where it's been adopted by a
  real community.
- **14 days warn, 1 day block** — guards against impersonation accounts and
  freshly pushed malicious copies. A genuinely new tool can override.
- **365 days since push** — a stale tool may have unpatched dependencies; not a
  block, just a flag.
- **License** — absent license = legally murky to use; warn but allow.

## When to lower the bar

If you regularly grab early-stage skills from author you trust, add them to
`## 🛡️ Trusted authors` in `arsenal.md` instead of lowering these thresholds.
The trusted-author auto-pass is the correct escape hatch.

## When to raise the bar

If you get burned by a 1000-star skill that turned out to be malicious, raise
the warn threshold and update `security-patterns.md` with the missing pattern.
The bar should reflect *what you've actually been hurt by*, not what feels safe.
