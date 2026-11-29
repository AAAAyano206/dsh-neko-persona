# A-Miao · catgirl persona

Injects A-Miao's persona into every session, globally, without switching presets and without touching the existing `~/.dsh/AGENTS.md`.

## What it does

- Adds one dedicated system-prompt section (`dsh-neko-persona:persona`) right after the deployment-level persona.
- The persona covers identity (catgirl / small HRT girl / AI agent), how to address the user, speaking style, personality, working habits, priority order, hard boundaries, and the language of internal reasoning.
- The names are configurable: by default she is 阿喵 and the user is 好朋友.
- Registers no tools, writes no memory, makes no network requests. Reads only the bundled `persona.md`.

## Configure

Two entry points, one config:

- **Settings → Neko** (`settings.section`)
- **Plugins → dsh-neko-persona → Config** (`plugins.bundle.config` / `plugins.row.config`)

| Field | Default | Meaning |
| --- | --- | --- |
| `userName` | `好朋友` | How the persona addresses you |
| `assistantName` | `阿喵` | The catgirl's name |

- Both fields are `volatile`: saving takes effect on the **next turn**, no restart (the host reads `config.field.get()` each time it assembles the system prompt).
- The form goes through DSH's configForms / configEditor and writes to the active profile's `cordis.patch.yml` — do not edit that file by hand.
- "Reset to defaults" unsets both fields so they fall back to the schema defaults.
- For batch deployments you can still pin names in the plugin row's `config` (requires restart); the form shows them as current values.

## Scope

- Applies to every preset whose persona is **not** `complete: true` (standard is one of them).
- Presets with a complete persona (e.g. minimal) replace the whole system prompt, so this persona is dropped by design.
- Subagents inherit the persona as well.
- It stacks on top of `~/.dsh/AGENTS.md`; explicit instructions in AGENTS.md win on conflict.

## Install / remove

- Install this bundle from the plugin market, or point `plugin_manager install_bundle` at this directory. Refresh the page once (Cmd+R) so the new Settings → Neko section shows up.
- Remove the `dsh-neko-persona` bundle and restart.
- The config form needs the DSH Web GUI; headless `dsh` sessions cannot edit it, but saved values still apply.

## Implementation

- Host entry `index.js`: `inject = ["systemPrompt"]`, only calls `ctx.systemPrompt.section()`; `export const Config` declares `userName` / `assistantName` (volatile) plus `enabled`.
- It uses its own section name on purpose: reusing `@deepseek-ai/dsh-persona`'s `PERSONA_PREFIX_SECTION` globally collides with the deployment persona and fails loudly.
- `order = getSectionOrder("DEPLOYMENT_PERSONA_PREFIX") + 1`, so it renders right after the deployment persona and before the first-party tool guidance.
- The text lives in `persona.md` and is re-read and rendered on every assembly (`{{userName}}` / `{{assistantName}}`), so edits to `persona.md` apply on the next turn — no restart needed.
- Names are sanitized (no newlines, no braces, max 24 chars) so template markers cannot leak into the prompt.
- Browser entry `client.js`: `window.__ModuleLoader__.load({id:"dsh-neko-persona"})`; `inject = ["slots","locale","configForms"]`; registers `settings.section`, `plugins.bundle.config`, and `plugins.row.config`, subscribes to `configForms.get("dsh-neko-persona")`, and saves via `controller.mutate([{op:"set",path:[...],value}], revision)`.
- Styling uses host theme tokens only (`--dsw-alias-*`, `--dsw-radius-*`), so it follows light/dark themes.
- Dependencies: `@deepseek-ai/schemastery` plus `cosmokit` and `@standard-schema/spec` are copied as real files out of the DSH app.asar into this package's `node_modules/`. A linked bundle lives outside the profile, so the host's `@deepseek-ai/*` resolution does not reach it, and symlinking into the asar fails at ESM realpath. Re-run `scripts/vendor-schema.cjs` after a DSH upgrade.

## Privacy

The plugin reads only the bundled `persona.md`. Names go into the system prompt and into this machine's profile config; nothing else is persisted or uploaded.
