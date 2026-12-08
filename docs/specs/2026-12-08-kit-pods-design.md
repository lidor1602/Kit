# Kit pods: per-project stack loadouts

**Status: deferred.** Revisit when a stack brings heavy stack-specific tooling (e.g. Go or Rust).

Designed 2026-12-08 for v3.3.0, then cut back to the parts that pay off today (see the last section). A second docs
check and one test the same day moved the recommendation from plugin pods to settings-block pods (approach A).

## Intent

Keep only an always-used core installed globally: superpowers, ponytail, mattpocock-skills, kit, napkin, and the
code-reviewer and security-reviewer agents. Turn everything stack-specific into a **pod** that `/kit` switches on
per project when it detects the stack, written into the repo's committed `.claude/settings.json` (never
`settings.local.json`) so the loadout goes with the repo through GitHub.

## Why it was deferred

Nothing goes wrong today with the stack-specific parts installed globally:

- The language rules in `~/.claude/rules/<lang>/` carry `paths:` frontmatter, so they load only when Claude reads or
  edits a file of that language. In a repo without Python, the Python rules cost nothing.
- The global JS/TS format and type-check hooks check the file extension and do nothing elsewhere.
- Hallmark and Unslop sit at `skillOverrides: "name-only"`. `skillOverrides` doesn't apply to plugin skills, so
  moving them into a plugin pod would undo that and put their full descriptions in every frontend session.
- On 2026-12-08 the repos were four JS/React, one TypeScript and one Python, and none used Rust, Go or Kotlin. The
  Rust, Go and Kotlin formatter hooks in `kit.md` had no project.

A pod pays off when a stack brings tooling that is heavy *and* can't be scoped by file type: several agents,
always-on hooks, an MCP server, a big skill set.

## Claude Code facts the design rests on

From the docs on 2026-12-08 (code.claude.com/docs/en/...), checked twice that day, plus one test. Re-check them
before building; plugin loading was changing quickly.

### What can be switched per project

| Item | Per project? | How |
|---|---|---|
| Plugins | Yes | `enabledPlugins` in the repo's `.claude/settings.json`, per plugin id; a project `true` beats a user `false`. The plugin must be installed on the machine first (fact 4). Its skills, agents and hooks load only where it is enabled. (plugins/loading, hooks-guide, sub-agents) |
| Personal skills (`~/.claude/skills`) | Yes | `skillOverrides` in the repo's settings, key by key. Values: `on`, `name-only`, `user-invocable-only`, `off`. Works in user, project and local settings; doesn't reach plugin skills. (skills) |
| Project skills (`<repo>/.claude/skills`) | Yes | Load only in that repo. (skills) |
| Agents | Only as files or a plugin | `<repo>/.claude/agents/` (on the same name, project beats user beats plugin), or a plugin. No setting switches a global agent on or off per project. (sub-agents) |
| Hooks | Yes | Hooks in the repo's settings run in addition to the global ones, and run even before folder trust. A plugin's hooks run only where the plugin is enabled. (hooks-guide, permissions) |
| Rules | Only as files | `<repo>/.claude/rules/`. A rule with `paths:` loads when a matching file is read or edited, never at session start, for user and project rules alike. Plugins can't carry rules. (memory, plugins/components) |
| Settings in a folder of repos | No | Only the start folder's `.claude/settings.json` is read; a sub-repo's is ignored. (settings) |

**Tested 2026-12-08:** with `hallmark: "name-only"` in the global `skillOverrides` and `hallmark: "off"` in a scratch
folder's `.claude/settings.json`, a `claude -p` run in that folder no longer listed hallmark, while unslop and napkin
(absent from the folder's settings) stayed. The project value wins key by key, and the other global keys survive. The
reverse case, which approach A needs (global `off`, project `name-only`), rests on the same precedence but was not
tested.

### Facts

1. **Plugins and personal skills can be switched on per project; agents and global hooks can't.** `enabledPlugins`
   (`"name@marketplace": true`) turns a plugin on, and `skillOverrides` turns a personal skill on, both key by key
   over the user value (the test above). A loose agent in `~/.claude/agents` and a hook in `~/.claude/settings.json`
   can't be switched off per project, so a pod's agents and hooks have to come in a plugin.
   (settings-reference, plugins/loading, skills)
2. **Precedence is per plugin id**: managed > `--settings` > local > project > user. A project `true` beats a user
   `false`; only `settings.local.json` can switch off what the project switches on. (plugins/loading, "Find where a
   plugin is enabled")
3. **Install scope.** `claude plugin install <p>@<m> --scope project` writes the `enabledPlugins` entry to the
   committed `.claude/settings.json`; files go to the global cache (`~/.claude/plugins`). Another project without
   the entry doesn't load it. A plugin installed at user scope and set `false` there loads only where a project sets
   it `true`. (plugins/install, plugins/cli-reference, plugins/loading)
4. **A fresh clone doesn't install pods.** "A plugin enabled only in your project's `.claude/settings.json` doesn't
   load at session start until you install it on your machine"; `/plugin` shows it under Errors as "isn't installed
   here". `extraKnownMarketplaces` in the project settings registers the marketplace, but only after the workspace
   trust dialog, and silently not at all in an untrusted folder or a `-p` run. (plugins/loading, settings-reference)
   The second check reads the two sections of plugins/loading together: the background download ("Plugins and
   marketplaces that aren't on disk at session start") happens only when the marketplace is declared in the
   project's `extraKnownMarketplaces` and isn't on disk, after trust; a plugin from an external source is fetched
   only when user, local, `--settings` or managed settings set it `true`. **Still test** on a throwaway clone with a
   throwaway `CLAUDE_CONFIG_DIR` before relying on it.
5. **Plugins can't carry rules.** A plugin ships skills, agents, commands, hooks, MCP and LSP servers, and output
   styles; not `.claude/rules/` memory. The docs say Claude Code doesn't load a CLAUDE.md at the plugin root and point
   authors to skills for instructions. Rules stay global (path-scoped) or get copied into each repo.
   (plugins/components)
6. **Plugin agents are namespaced** by their plugin, so `typescript-reviewer` in a pod becomes
   `<pod>:typescript-reviewer`, and the global rules that name agents need updating.
7. **Settings are read from the folder Claude starts in.** A sub-repo's `.claude/settings.json` isn't read when
   Claude starts in a parent folder that holds several repos. Trust is per git repo root. (settings, permissions)
8. **Limiting a plugin skill.** `disable-model-invocation: true` in a skill's frontmatter takes it out of the model's
   context: only `/name` runs it. `user-invocable: false` only hides it from the `/` menu. For a plugin skill the
   documented options are editing its frontmatter or disabling the plugin; `deny: Skill(...)` is documented as rule
   syntax but not shown for plugin skills. (skills)

Fact 6 is from general knowledge of the plugin format, not from either docs check. Confirm it on the plugins
reference page before building.

## Approaches considered

- **A. Settings-block pods. Recommended.** A pod is a settings block that `/kit` merges into the repo's
  `.claude/settings.json`. It switches on personal skills with `skillOverrides` and plugins with `enabledPlugins`,
  whichever its pieces need. Hallmark and Unslop stay personal skills and keep `name-only` (fact 1, the test).
  Costs: a pod holds two kinds of switch; agents and hooks still need a plugin, with its one install per machine
  (fact 4) and namespaced agents (fact 6).
- **B. Every pod a plugin in Kit's own marketplace (`lidor-skills`)**, switched on with `enabledPlugins`. One
  mechanism; updates come through the marketplace. Costs: Hallmark and Unslop lose `skillOverrides`, so they either
  run only as `/pod-frontend:…` with `disable-model-invocation` (fact 8) or load their full descriptions in every
  frontend session; plus facts 4 and 6. This was the first pick, before the per-key test.
- **C. Copy pod files into each repo** (`.claude/skills`, `.claude/agents`, `.claude/rules`, hooks in settings).
  Works on a fresh clone with no install, but duplicates third-party files and their licenses into every repo
  (Hallmark alone has ~50 images) and drifts when one is updated.
- **D. Keep everything global and hide it per project** (`skillOverrides`, `deny`). Every repo that doesn't want an
  item needs its own block, a new repo gets everything, and agents and global hooks can't be hidden this way.

## The design (approach A)

- **Pods**, each a settings block that `/kit` merges:
  - `pod-frontend` [react, vue, vite, next, svelte]:
    `{"skillOverrides": {"hallmark": "name-only", "unslop": "name-only"}}`. Hallmark and Unslop stay personal
    skills (Kit `setup/`); the global settings set both to `"off"`.
  - `pod-js` [typescript, javascript]: `{"enabledPlugins": {"pod-js@lidor-skills": true}}`. The plugin is a folder
    in the Kit repo listed in `.claude-plugin/marketplace.json`: typescript-reviewer, and the JS/TS format and
    type-check hooks (plus the ECC scripts and `lib/` they need) in its `hooks/hooks.json`, run through
    `${CLAUDE_PLUGIN_ROOT}`.
  - `pod-python` [python, django]: `{"enabledPlugins": {"pod-python@lidor-skills": true}}`, a plugin with
    python-reviewer and the `black` hook.
  - Rust, Go and Kotlin: no pod until a repo needs one. Then a hooks-only block with the formatter one-liner from
    `kit.md`; no plugin needed.
- **Stays global:** the core above, all rules (fact 5), `frontend-design` (it comes with the claude.ai account and
  can't be moved), and the built-in dataviz and claude-api.
- **Global settings:** `hallmark` and `unslop` set to `"off"`. `pod-js` and `pod-python` installed once per machine
  at user scope and set `false`, so they load only where a repo sets them `true` (facts 2 and 3).
- **`kit.md`:** a Pods table, `Name | Tags | Settings | Why`, where Settings is the JSON block to merge. It replaces
  the Hooks table. The Plugins table keeps the core, tagged `always`.
- **`/kit`:** merges each matching pod's block into the repo's committed `.claude/settings.json`: merge only, diff
  shown first, the way hooks are merged today. It adds `lidor-skills` to the project's `extraKnownMarketplaces` so
  a clone knows where the pod plugins come from. Never in a folder of repos (shipped in v3.3.0).
- **Reminder:** a pod plugin switched on in the repo but missing from `installed_plugins.json` on this machine gets
  a once-only nudge with the install command (covers fact 4).
- **Test before building:** the reverse per-key case (global `off`, repo `name-only`), and fact 4 on a throwaway
  clone with a throwaway `CLAUDE_CONFIG_DIR`.
- **Order of work:** build and commit; push (the marketplace installs from GitHub, so pod plugins can't be installed
  until then); install `pod-js` and `pod-python` once and set them `false` globally; run `/kit` in each active repo
  and commit its settings; only then set Hallmark and Unslop to `"off"` globally, remove the moved agents and hooks
  from `~/.claude`, and update the rules that name them, so no repo loses a reviewer in between.

## What shipped in v3.3.0 instead

The parts that help without pods:

- `scripts/detect.js`: one stack detection for `/kit` and the hook, reading npm workspaces.
- `/kit` refuses a folder that holds several repos and names the project folders to start in (fact 7).
- The SessionStart hook nudges once when a project's detected stack no longer matches its trail's newest
  `Stack detected:` line, and stays silent in a folder of repos.
