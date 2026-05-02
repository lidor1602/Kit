# Trusted Marketplace Sources

Only install from sources in this list. Reject everything else without prompting.

## Tier 1 — Anthropic Official (auto-approve, no star check needed)

| Marketplace ID | GitHub Path | Notes |
|----------------|-------------|-------|
| claude-plugins-official | anthropics/claude-plugins-official | Manually vetted by Anthropic |
| anthropics-skills | anthropics/skills | Anthropic-built skills |

## Tier 2 — Verified Community (require 2000+ stars + clean SKILL.md audit)

| Marketplace ID | GitHub Path | Stars | Why Trusted |
|----------------|-------------|-------|-------------|
| everything-claude-code | affaan-m/everything-claude-code | 141k | Large community, widely adopted |
| superpowers | obra/superpowers | 137k | Well-known author, heavily audited |
| trailofbits | trailofbits/skills | 5k | Trail of Bits security firm, 40+ audited skills |
| ui-ux-pro-max | nextlevelbuilder/ui-ux-pro-max-skill | 59.6k | Widely adopted UX/UI skill |

## Tier 3 — User Personal Repo (auto-approve, self-authored)

Any repo matching the configured personal repo path in the skill invocation.

## Hard Blocks — Never Install From

- clawhub.ai — 36% injection rate (Snyk ToxicSkills 2026)
- skillsmp.com — completely unvetted, 231k unreviewed skills
- Any repo with < 2000 stars (Tier 2 only)
- Any repo created < 30 days ago
- Any skill that fails the SKILL.md security audit
