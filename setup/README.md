# setup/: the global Claude Code setup

The parts of the setup that are not per project and not plugins: copies Kit carries so a fresh machine can be
rebuilt. Each third-party folder keeps its own license and a `SOURCE.txt` with the pinned commit.

| Folder | Goes to | What | License |
|---|---|---|---|
| `skills/napkin/` | `~/.claude/skills/napkin/` | Per-repo runbook skill (blader/napkin @ `27fa60a8`) | MIT, `LICENSE` |
| `skills/hallmark/` | `~/.claude/skills/hallmark/` | Design audit skill, audit only (Nutlope/hallmark @ `04977e15`) | MIT, `LICENSE` |
| `skills/unslop/` | `~/.claude/skills/unslop/` | Redesign skill for existing UI (heydamir/unslop @ `8091f22a`) | CC BY 4.0, `LICENSE`, `CITATION.cff` |
| `agents/` | `~/.claude/agents/` | code-reviewer, typescript-reviewer, security-reviewer, python-reviewer (ECC @ `df4f2df2`) | MIT, `LICENSE-everything-claude-code` |
| `scripts/` | `~/.claude/scripts/` | Hook scripts and their `lib/` (ECC @ `df4f2df2`) | MIT, `LICENSE-everything-claude-code` |
| `hooks/usage_alert.py` | `~/.claude/hooks/` | Usage alert at each 20% of the 5-hour and weekly windows | Kit's MIT |
| `rules/` | `~/.claude/rules/` | Global rules, derived from ECC's | MIT notice in the folder |
| `settings.json` | merged into `~/.claude/settings.json` | Plugins, marketplaces, skill overrides, deny rules, hooks | Kit's MIT |

**Attribution:** Unslop is by Damir Sokolovsky (https://github.com/heydamir/unslop), licensed under
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), and is copied unmodified. The everything-claude-code
files are by Affaan Mustafa (https://github.com/affaan-m/everything-claude-code), MIT; the rules are modified,
the agents and scripts are not.

## Restore

1. Install the plugins: `superpowers@claude-plugins-official`, `ponytail@ponytail` (marketplace
   `DietrichGebert/ponytail`), `mattpocock-skills@mattpocock` (marketplace `mattpocock/skills`) and
   `kit@lidor-skills` (marketplace `lidor1602/Kit`).
2. Copy the folders above to where the table says.
3. Merge `settings.json` into `~/.claude/settings.json`: replace `<HOME>` with your home folder, written with
   forward slashes. Merge; never overwrite existing entries.
4. Global git ignore: `git config --global core.excludesFile '~/.config/git/ignore'`, with
   `**/.claude/settings.local.json` and `**/.claude/napkin.md` in that file.
5. Private skills of your own are not in this repo. Clone them from their private repos; the list and the
   commands are in your local `~/.claude/SETUP-MANIFEST.md`.
6. The rest comes with the claude.ai account: frontend-design, the anthropic-skills set, and the built-in MCP servers.

Needs on the machine: Node (the hooks), Python 3 (usage_alert.py), git. Hallmark's render checks also want
puppeteer-core and a Chromium browser (`CHROME_PATH`; Edge works).
