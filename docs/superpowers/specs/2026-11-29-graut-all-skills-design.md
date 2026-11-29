# Graut 1.7: every skill installed and listed, nothing blocks the user

## Why
On Antigravity and through the `skills` installer only one `graut` skill appears: the 36 specialists sit inside
its folder, and Antigravity scans one level deep. The installer also tries to install large tools nobody asked
for, writes notes into `GEMINI.md`, `AGENTS.md` and `CLAUDE.md`, and the instructions let an agent stop a task
over a missing tool.

## Goals
- All 37 skills (`graut` and 36 specialists) are installed and listed by every route: `npx`, `npx skills add`,
  git clone, copying from GitHub, and the Claude Code plugin.
- `/graut <skill name> ...` uses that skill; `/graut <problem>` picks the right ones.
- CodeGraph is installed by default (Pranjal, same day), into `~/.graut/codegraph` so no administrator rights are
  needed; a failure never stops the install, and `--no-codegraph` skips it. Nothing else is installed unless the
  user asks with `--full`.
- A missing optional tool never stops a task.
- Instruction files are not edited unless the user asks with `--activate`.

## Non-goals
Changing the text of the bundled skills; new features in the panel.

## Approaches
1. **Every skill a top-level folder `skills/<name>/SKILL.md`** (chosen by Pranjal). One layout works for every
   route. Cost: about 3,500 tokens of descriptions in every session.
2. Core set listed, the rest on request: cheaper, but most skills stay unlisted.
3. Keep one folder and generate copies at install time: `npx` would work, GitHub and `skills` installs would not.

## Design
- `skills/graut/` keeps the router, playbooks, scripts and library. Each specialist moves to `skills/<name>/`.
  `graut` reads `<GRAUT>/../<name>/SKILL.md`.
- Claude Code: the plugin's skills are listed as `graut:<name>` and can be chosen by the model, so the
  generated `commands/` folder is removed.
- A folder the user made themselves is never replaced; it is reported. A Graut copy (marked, or carrying
  Graut's license files) is updated.
- Old Graut notes in instruction files are removed on install.
- `doctor` fails only when skills are missing; tools are listed as optional.

## Done when
Installer, skill and panel tests pass; the `skills` installer lists 37; installs into throwaway homes show 37
folders for Claude Code, Codex, Antigravity, Gemini and Cursor; the checks pass on Windows, macOS and Linux.
