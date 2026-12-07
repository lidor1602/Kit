# Kit pods: per-project stack loadouts

**Status: deferred.** Revisit when a stack brings heavy stack-specific tooling (e.g. Go or Rust).

Designed 2026-12-08 for v3.3.0, then cut back to the parts that pay off today (see the last section).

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
  moving them into a pod would undo that and put their full descriptions in every frontend session.
- On 2026-12-08 the repos were four JS/React, one TypeScript and one Python, and none used Rust, Go or Kotlin. The
  Rust, Go and Kotlin formatter hooks in `kit.md` had no project.

A pod pays off when a stack brings tooling that is heavy *and* can't be scoped by file type: several agents,
always-on hooks, an MCP server, a big skill set.

## Claude Code facts the design rests on

From the docs on 2026-12-08 (code.claude.com/docs/en/...). Re-check them before building; plugin loading was
changing quickly.

1. **Only plugins can be switched on per project.** `enabledPlugins` in a project's `.claude/settings.json`
   (`"name@marketplace": true`) turns a plugin on. Loose skills and agents in `~/.claude` can't be switched on per
   project, only hidden (`skillOverrides` for personal skills, `deny: Skill(name)`). So a pod has to be a plugin.
   (settings-reference, plugins/loading)
2. **Precedence is per plugin id**: managed > `--settings` > local > project > user. A project `true` beats a user
   `false`; only `settings.local.json` can switch off what the project switches on. (plugins/loading, "Find where a
   plugin is enabled")
3. **Install scope.** `claude plugin install <p>@<m> --scope project` writes the `enabledPlugins` entry to the
   committed `.claude/settings.json`; files go to the global cache (`~/.claude/plugins`). Another project without
   the entry doesn't load it. (plugins/install, plugins/cli-reference)
4. **A fresh clone doesn't install pods.** "A plugin enabled only in your project's `.claude/settings.json` doesn't
   load at session start until you install it on your machine"; `/plugin` shows it under Errors as "isn't installed
   here". `extraKnownMarketplaces` in the project settings registers the marketplace, but only after the workspace
   trust dialog, and silently not at all in an untrusted folder or a `-p` run. (plugins/loading, settings-reference)
   **Unresolved:** another section of plugins/loading ("Plugins and marketplaces that aren't on disk at session
   start") says enabled plugins are downloaded in the background. Test on a throwaway clone with a throwaway
   `CLAUDE_CONFIG_DIR` before relying on either.
5. **Plugins can't carry rules.** A plugin ships skills, agents, commands, hooks, MCP and LSP servers, and output
   styles; not `.claude/rules/` memory. Rules stay global (path-scoped) or get copied into each repo.
6. **Plugin agents are namespaced** by their plugin, so `typescript-reviewer` in a pod becomes
   `<pod>:typescript-reviewer`, and the global rules that name agents need updating.

Facts 5 and 6 are from general knowledge of the plugin format, not from that day's docs check. Confirm them on the
plugins reference page before building.
7. **Settings are read from the folder Claude starts in.** A sub-repo's `.claude/settings.json` isn't read when
   Claude starts in a parent folder (e.g. `G:\Claude`). Trust is per git repo root. (settings, permissions)

## Approaches considered

- **A. Pods as plugins in Kit's own marketplace (`lidor-skills`)**, switched on with `enabledPlugins` in the repo's
  settings. Native, travels with the repo, one copy of each third-party skill. Costs: one install per machine
  (fact 4), namespaced agents (fact 6), loses `skillOverrides` (Why, above). **Picked.**
- **B. Copy pod files into each repo** (`.claude/skills`, `.claude/agents`, `.claude/rules`, hooks in settings).
  Works on a fresh clone with no install, but duplicates third-party files and their licenses into every repo
  (Hallmark alone has ~50 images) and drifts when one is updated.
- **C. Keep everything global and hide it per project** (`skillOverrides`, `deny`). Doesn't travel with the repo,
  and plugin skills can't be hidden this way.

## The design (approach A)

- **Pods**, each a plugin folder in the Kit repo listed in `.claude-plugin/marketplace.json`:
  - `pod-frontend` [react, vue, vite, next, svelte]: hallmark, unslop.
  - `pod-js` [typescript, javascript]: typescript-reviewer, and the JS/TS format and type-check hooks (plus the
    ECC scripts and `lib/` they need) in the plugin's `hooks/hooks.json`.
  - `pod-python` [python, django]: python-reviewer and the `black` hook.
  - Rust, Go and Kotlin: no pod until a repo needs one.
- **Stays global:** the core above, all rules (fact 5), and `frontend-design` (it comes with the claude.ai account
  and can't be moved).
- **`kit.md`:** pods are rows in the Plugins table. A row tagged `always` installs at user scope; a row tagged with
  a stack installs at project scope. The Hooks table goes away; hooks live inside pods.
- **`/kit`:** for each matching pod, `claude plugin install <pod>@lidor-skills --scope project`, and add
  `lidor-skills` to the project's `extraKnownMarketplaces` so a clone knows where the pod comes from.
- **Reminder:** a pod switched on in the repo but missing from `installed_plugins.json` on this machine gets a
  once-only nudge with the install command (covers fact 4).
- **Order of work:** build and commit; push (the marketplace installs from GitHub, so pods can't be installed until
  then); run `/kit` in each active repo and commit its settings; only then remove the moved pieces from
  `~/.claude`, and update the rules that name them, so no repo loses a reviewer in between.

## What shipped in v3.3.0 instead

The parts that help without pods:

- `scripts/detect.js`: one stack detection for `/kit` and the hook, reading npm workspaces.
- `/kit` refuses a folder that holds several repos and names the project folders to start in (fact 7).
- The SessionStart hook nudges once when a project's detected stack no longer matches its trail's newest
  `Stack detected:` line, and stays silent in a folder of repos.
