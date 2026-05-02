# setup-project

A Claude Code skill that auto-detects your project's tech stack and installs
the right skills, plugins, and hooks — with a 3-layer security audit before
touching anything.

## What it does

1. **Detects your stack** — reads package.json, Cargo.toml, go.mod, requirements.txt, etc.
2. **Maps to skills** — picks the right skill set for your language + framework
3. **Security audits each candidate** — 3 checks before any install:
   - Trusted marketplace whitelist (hard block if not listed)
   - Star count ≥ 2000 (hard block if below)
   - SKILL.md content scan for prompt injection + exfiltration patterns
4. **Shows you the plan** — full list of what will be installed, what was blocked and why
5. **Installs on confirmation** — registers marketplaces, installs skills, configures hooks
6. **Updates CLAUDE.md** — documents what's installed and why

## Security Model

Only installs from these trusted sources:

| Source | Trust Level |
|--------|-------------|
| anthropics/claude-plugins-official | Tier 1 — Anthropic-vetted |
| anthropics/skills | Tier 1 — Anthropic-built |
| obra/superpowers (137k stars) | Tier 2 — verified community |
| affaan-m/everything-claude-code (141k stars) | Tier 2 — verified community |
| trailofbits/skills (5k stars) | Tier 2 — security-research-grade |
| nextlevelbuilder/ui-ux-pro-max-skill (59.6k stars) | Tier 2 — UX/UI specialist |

Everything else is blocked. No exceptions.

Context: Snyk's ToxicSkills study (Feb 2026) found 36% of community skills
contained prompt injection payloads. The 2000-star threshold cuts ~90% of
the risky long tail.

## Installation

Register this repo as a marketplace:
```
/plugin marketplace add lidor1602/Setup-Project
```

Install the skill:
```
/plugin install setup-project@lidor-skills
```

Or invoke directly with:
```
/setup-project
```

## Usage

Just say "setup project" or run `/setup-project` at the start of any project.
The skill auto-triggers when starting work in a project with no `.claude/settings.json`.

## Adding More Trusted Sources

Edit `skills/setup-project/trusted-sources.md` to add marketplaces.
Before adding, verify:
- Stars ≥ 2000
- Repo age > 30 days
- Known author or organization
- Manually review a sample of SKILL.md files

## Extending Stack Mappings

Edit `skills/setup-project/stack-mapper.md` to add new stacks or skills.
Each entry needs: skill name, marketplace ID, star count.
