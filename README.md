<div align="center">

<img src="assets/icon.jpg" alt="Grey Graut agent surrounded by a yellow aura" width="124">

# Graut

**One coding skill for debugging, design, AI and code review**

[![Install checks on Windows, macOS and Linux](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml/badge.svg?branch=main)](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml)
&nbsp; [npm package](https://www.npmjs.com/package/graut-daily-assist) · [Latest release](https://github.com/Pranjal240/Graut/releases/latest)

[Install](#install) · [Examples](#what-changes-in-an-answer) · [Token usage](#token-usage) · [Claude panel](#claude-code-panel) · [Upgrade](#upgrade) · [Uninstall](#uninstall)

</div>

Graut helps your coding agent trace a problem to the code that caused it, make a focused change and check the result. One `/graut` command gives the agent access to **36 specialist guides** and four playbooks. It reads the ones relevant to your task.

![Example debugging response. Replacing quantity || 1 with quantity ?? 1 preserves zero and fixes the failing cart test.](assets/readme/cart.png)

*Worked example with a $25 item. The zero-quantity test failed before the change. After the fix, all three cases passed for zero, two and an omitted quantity.*

## Install

1. Install [Node.js](https://nodejs.org/) 18.3 or newer. Check that `node --version` and `npx --version` work in PowerShell on Windows or Terminal on macOS and Linux.
2. Run this once in the terminal. Accept the npm download prompt if it appears.

   ```sh
   npx graut-daily-assist
   ```

3. Close and reopen your coding agent. In a project, try `/graut trace the failing test, fix it and rerun it`. With the Claude Code plugin, use `/graut:graut trace the failing test, fix it and rerun it`.
4. Check the installation from the terminal.

   ```sh
   npx graut-daily-assist doctor
   ```

A complete installation reports **37/37 components** per agent. That counts Graut and its 36 internal guides. Your agent lists one skill. Optional tool notices tell you which features need extra software.

The installer detects nine agents and uses the shared Codex skills directory as a fallback. It also sets up local code lookup with CodeGraph, reusing an existing installation when available. A new copy takes about 60 MB to download and 280 MB on disk. You can keep working with ordinary file search if setup fails.

<details>
<summary><b>Choose agents, skip downloads or enable project reminders</b></summary>

Run one of these alternatives in place of the default install command.

| Goal | Terminal command |
|---|---|
| Install only for Claude Code and Codex | `npx graut-daily-assist --agents claude,codex` |
| Install for one agent with no CodeGraph download | `npx graut-daily-assist --agents cursor --no-codegraph` |
| Install the plain Claude skill without the panel | `npx graut-daily-assist --agents claude --no-plugin` |
| Skip system dependency setup | `npx graut-daily-assist --no-system-deps` |
| Request all optional tools up front | `npx graut-daily-assist --full` |
| Add a persistent reminder in supported agent instructions | `npx graut-daily-assist --activate` |

The Claude plugin supplies its reminder at session start. For plain installations, `--activate` can add a marked block to `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`. Graut saves an existing file as `.graut.bak` before adding its first block. A normal reinstall without `--activate` removes a previous Graut block.

| Agent | `--agents` name | Plain skill folder under your home directory |
|---|---|---|
| Claude Code | `claude` | `.claude/skills/graut` |
| Codex | `codex` | `.agents/skills/graut` |
| Antigravity | `antigravity` | `.gemini/config/skills/graut` |
| Gemini CLI | `gemini` | `.gemini/skills/graut` |
| Cursor | `cursor` | `.cursor/skills/graut` |
| OpenCode | `opencode` | `.config/opencode/skills/graut` |
| Copilot CLI | `copilot` | `.copilot/skills/graut` |
| Windsurf | `windsurf` | `.codeium/windsurf/skills/graut` |
| Kiro | `kiro` | `.kiro/skills/graut` |

</details>

<details>
<summary><b>Install through Claude Code, GitHub, a global CLI or a manual copy</b></summary>

**Claude Code plugin.** In Claude Code 2.1.275 or later, run the following in chat and restart Claude Code.

```text
/plugin install graut --marketplace Pranjal240/Graut
```

If your version uses separate marketplace commands, run these in order.

```text
/plugin marketplace add Pranjal240/Graut
/plugin install graut@graut
```

**GitHub.** With Git installed, run `npx github:Pranjal240/Graut`. For a local checkout, use these steps.

```sh
git clone -c core.longpaths=true https://github.com/Pranjal240/Graut.git
cd Graut
node skills/graut/scripts/graut.js
```

**Global CLI.** Install the command, then run it once to set up your agents.

```sh
npm install -g graut-daily-assist
graut
graut doctor
```

**Manual copy.** Copy the complete [skills/graut](skills/graut) directory into the appropriate location in the table above. Keep `SKILL.md`, `modules`, `scripts`, `library` and `playbooks` together. The skills CLI can also install this folder with `npx skills add Pranjal240/Graut -g -s graut`.

For the plugin-only and manual routes, run `npx graut-daily-assist codegraph` to add local code lookup. Restart your agent after setup.

</details>

## What changes in an answer

Suppose you use two coding agents and want to remove Graut from just one. A useful answer needs the exact command, the scope of the change and a way to verify that the second installation survived.

![Example answer showing a Codex-only uninstall and a successful Cursor check](assets/readme/answer.png)

This example is based on a check in a temporary home. After `uninstall --agents codex`, the Codex skill folder was gone and `doctor --agents cursor` reported 37/37 components. You can inspect the [removal logic](skills/graut/scripts/graut.js#L456-L487) and [installer tests](test/graut.test.js).

For code changes, Graut asks the agent to identify the caller, reproduce the issue, make a focused edit and run the relevant check again. If a check needs access the agent lacks, the reply should identify the unverified behavior.

### Prompts to try

| Ask Graut | What to look for in the response |
|---|---|
| `/graut why does saving a profile send two requests?` | A trace from the UI event to the request, a reproduction and a check that counts requests after the fix. |
| `/graut review my diff before release` | Findings tied to changed lines, affected callers and missing tests. Use **Audit** for a project-wide review. |
| `/graut plan a user table migration` | A staged plan with data checks, a rollback path and any decisions needed before changing production. |
| `/graut improve checkout on small screens` | A layout pass, a keyboard and focus check, and a comparison at phone and desktop widths. |
| `/graut why does my assistant cite the wrong document?` | A retrieval test that checks which passages were found before changing the prompt. |
| `/graut check my 99% validation score` | A simple baseline and checks for duplicate records, data leakage and preprocessing fitted on validation data. |
| `/graut turn this launch into a short demo` | A storyboard, required media tools, a render when available and a check of the output. |

You can also name a guide directly, as in `/graut impeccable review my landing page` or `/graut:graut impeccable review my landing page` in Claude Code.

<details>
<summary><b>See all 36 guides and four playbooks</b></summary>

| Task | Internal guides |
|---|---|
| Implementation and high-risk changes | `gravitas`, `gravitas-python`, `gravitas-typescript`, `gravitas-highstakes` |
| Review, simplification and technical debt | `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help` |
| Interface design and accessibility | `ui-ux-pro-max`, `impeccable`, `web-design-guidelines`, `ui-styling` |
| Brand and presentation design | `brand`, `design`, `design-system`, `banner-design`, `slides` |
| Launch videos and rendering | `brag`, `brag-slim`, `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use` |
| Explainers, captions and social formats | `vox-explainer`, `camera-3d-captions`, `duo`, `p5-paint-animation`, `prod-by-claude`, `x-posting-license`, `day-in-my-life`, `session-story` |
| Skill creation, discovery and inspection | `huashu-nuwa`, `search-skill`, `skill-inspector` |

Read the [routing instructions](skills/graut/SKILL.md), [guide folders](skills/graut/modules) or the playbooks for [debugging](skills/graut/playbooks/debug.md), [web development](skills/graut/playbooks/web.md), [AI applications](skills/graut/playbooks/ai.md) and [machine learning](skills/graut/playbooks/ml.md).

</details>

### A design example

The Chai Cart demo started with a one-line page and the request “make this website good.” The resulting page gives visitors a menu, quantity controls and a running order summary. The sample menu is labeled so visitors can distinguish it from live stock.

<p align="center">
  <img src="assets/example-website.jpg" width="700" alt="Chai Cart with three sample chai varieties, quantity controls and a copyable order">
</p>

## Token usage

Graut can reduce the amount of source code an agent reads. It asks CodeGraph for the relevant definition and its callers, loads guides as needed and keeps tool output focused on the lines that matter. The agent can still open surrounding files when a lookup leaves a question unanswered.

### Three lookups in Graut 2.0

The full CLI file contained **9,812 tokens**. Asking for `uninstall` returned the function, its caller and related symbols in **780 tokens**. That saved 9,032 tokens of code context compared with sending the whole file.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/readme/context.png">
  <img src="assets/readme/context.gif" alt="Input tokens for the full CLI file, 9,812. CodeGraph returned 909 for doctor, 780 for uninstall and 530 for upgrade.">
</picture>

The three lookups returned **90.7–94.6% less text by token count** than a full-file read. This comparison covers one tool result at a time. Total usage also includes instructions, prompts, other tools, cached reads and the model’s reply. An agent already reading a small excerpt has less room to save.

<details>
<summary><b>How to reproduce the code lookup comparison</b></summary>

The reference was [graut.js at commit 0a9b4ee](https://github.com/Pranjal240/Graut/blob/0a9b4ee54eedbe42218e3ed5901753b4e37b510a/skills/graut/scripts/graut.js). The test used a clean copy of Graut 2.0.0 on Windows, CodeGraph 1.6.4 and the `cl100k_base` encoding from `js-tiktoken` 1.0.21.

From the repository root, build the index once with `node skills/graut/scripts/graut.js context uninstall`. Then run these lookups with the index ready.

```sh
node skills/graut/scripts/graut.js context doctor
node skills/graut/scripts/graut.js context uninstall
node skills/graut/scripts/graut.js context upgrade
```

Count the complete CLI file once. For each result, normalize line endings to LF, trim leading and trailing whitespace and count the entire output with the same tokenizer. The `doctor` result included both the CLI function and the panel handler. The figures exclude the initial indexing message. Other tokenizers, project versions and index results can give different counts.

</details>

### What happened in full sessions?

An [earlier Graut experiment](https://github.com/Pranjal240/Graut/blob/6ea38bf3549cc6d366152dc01a9006ee2eecbc96/README.md#code-context-less-reading-fewer-tokens) used Claude Sonnet in Claude Code on a 342-file project. It ran each question twice per setup, without explicitly invoking `/graut`.

| Question | Without Graut | With Graut | Token change | Reported cost |
|---|---:|---:|---:|---:|
| What breaks if I change this function? | 154k | 108k | 30% fewer | $0.149 → $0.068 |
| How does this feature work? | 125k | 162k | 30% more | $0.180 → $0.106 |

The second task used more tokens and cost less because more reads came from the cache. These are two historical examples from the 1.x series. Actual savings depend on the project, model, cache and depth of verification.

**Measure your own workflow.** Start fresh sessions on the same commit with the same model and prompt. Compare runs with Graut enabled and disabled. Record whether each answer passed the same check, then compare total tokens, cost and time across several runs. In Claude Code, **Details → Copy** exports a session summary.

### Keep context focused

- Ask about a symbol or behavior. For example, run `npx graut-daily-assist context "createOrder payment retry"` in your project. The first lookup builds a local `.codegraph` index. Following calls sync edits and request up to three files with a 14,000-character result limit.
- Use `npx graut-daily-assist level lite` for explicit invocation and shorter replies. Reserve `ultra` for tasks that benefit from more checks.
- Graut asks the agent to keep short project notes in `.graut/memory.md` when it learns something useful. Decisions and failed approaches can save repeated investigation in future sessions.
- Use `npx graut-daily-assist context off` to pause indexed lookup and `npx graut-daily-assist context on` to restore it.

## Claude Code panel

Open **Details** above the prompt to check session cost, tokens, active time, context usage and the most recent recognized test run.

![Graut panel preview with Full selected, sample cost, token count, active time, context usage and 12 passing tests](assets/readme/panel.png)

*Illustrative session with sample values. The metrics row uses Graut’s [desktop renderer](hooks/metrics.ts).*

| Control or metric | How to use it |
|---|---|
| **Review** and **Audit** | Review the current changes or inspect the whole project. Both buttons request a report only. |
| **Doctor** and **Copy** | Check the installation or copy the current session summary. |
| **Tokens** and **context** | Tokens accumulate across turns, including cache usage. Context shows how much of the current window is occupied. |
| **Agent time** | Total duration of agent turns, with the recent average per turn underneath. |
| **Tests** | A code edit after a passing run marks the result for a rerun. |
| **Code index**, **reuse** and **callers** | When available, these show successful lookups, detected reuse and references to removed functions that may need attention. |

Use `/graut-panel off` to hide the panel and `/graut-panel on` to restore it. The terminal equivalents are `npx graut-daily-assist panel off` and `npx graut-daily-assist panel on`. Hiding the panel leaves the skill available.

### Choose a working level

| Level | When to use it |
|---|---|
| `off` | Leave Graut idle unless explicitly requested. |
| `lite` | Call Graut yourself for focused tasks. |
| `full` · default | Let Graut select guides for reviews, UI work, media and sensitive changes. |
| `ultra` | Ask for a written plan, specialist checks and a final review on substantial tasks. |

Choose a level in the panel or run `npx graut-daily-assist level full`. Run `npx graut-daily-assist level` to see the saved setting. For a persistent reminder on supported hosts, add `--activate` when setting a level.

## Tools and troubleshooting

| If you need to… | Run this in a terminal |
|---|---|
| Check installed components and optional tools | `npx graut-daily-assist doctor` |
| Repair code lookup | `npx graut-daily-assist codegraph` |
| Check a guide’s requirements | `npx graut-daily-assist tools brag` |
| Install that guide’s missing dependencies | `npx graut-daily-assist tools brag --install` |
| Search installed guides and catalogs | `npx graut-daily-assist find "kubernetes deploy"` |
| Scan and install a catalog entry | `npx graut-daily-assist add <id>` using an ID returned by `find` |
| See every command and flag | `npx graut-daily-assist --help` |

Some video guides require Node.js 22+ and FFmpeg. Specific guides also use Python, uv or their own npm packages. Image generation in `design` needs a provider key, and HeyGen voices and avatars need an account. The `day-in-my-life` and `session-story` guides use local agent transcripts. Review the [per-guide requirements](skills/graut/needs.json) before setting up optional tools.

- **PowerShell blocks npx.** Use `npx.cmd graut-daily-assist`.
- **The skill is missing.** Restart the agent, then check its specific installation with `npx graut-daily-assist doctor --agents codex`. Substitute your agent’s name from the install table.
- **The Claude panel is missing.** Check `claude plugin list` for `graut@graut`. If the plugin is active, run `/graut-panel on`. Plain skill installations provide the guides without the panel.
- **No code context.** Run the lookup from a source project and use a function or file name. If indexing is unavailable, the agent can search files directly.

## Upgrade

1. Close the agents you want to update.
2. Choose a source. To install the **latest published npm release**, rerun the installer.

   ```sh
   npx graut-daily-assist@latest
   ```

   To install the **current GitHub main branch**, use the upgrade command. This route requires Git and also refreshes a global CLI installation when detected.

   ```sh
   npx graut-daily-assist upgrade
   ```

3. Include any flags you still want on the command you chose, such as `--agents codex,cursor`, `--activate` or `--no-codegraph`. Reopen your agents and run `npx graut-daily-assist doctor`.

**Coming from 1.x?** The installer migrates marked specialist folders into one Graut skill. Use `/graut <guide> <task>` or `/graut:graut <guide> <task>` in the Claude plugin.

<details>
<summary><b>Update another installation method</b></summary>

- **Global npm command** — run `npm install -g graut-daily-assist@latest`, then `graut` and `graut doctor`.
- **Claude marketplace** — run `claude plugin marketplace update graut`, then `claude plugin update graut@graut`. Restart Claude Code.
- **Git checkout** — from the repository root, run `git pull --ff-only`, then `node skills/graut/scripts/graut.js`.
- **Manual copy** — save any local edits and replace the complete `graut` folder with the updated one.

</details>

## Uninstall

1. Close your coding agents.
2. Remove Graut from all managed agents with this command.

   ```sh
   npx graut-daily-assist uninstall
   ```

   To remove it from **one agent only**, use this command instead.

   ```sh
   npx graut-daily-assist uninstall --agents codex
   ```

3. If you installed the global command, remove it after the agent cleanup with `npm uninstall -g graut-daily-assist`.
4. Restart the affected agents and confirm Graut is gone. For Claude Code, check `claude plugin list`.

A full uninstall removes Graut-managed skill folders, plugin files, marked reminders and the shared `~/.graut` directory, including downloaded catalog entries and Graut’s private CodeGraph installation. A targeted uninstall keeps shared state for other agents.

**Other installation methods.** For a standalone marketplace install, run `claude plugin uninstall graut@graut` followed by `claude plugin marketplace remove graut`. For a manual copy, remove only the `graut` folder you copied. For the skills CLI, use `npx skills remove graut -g` and select the relevant hosts.

Shared tools, Python packages, a separately installed CodeGraph, project indexes and project memory can remain. To remove a project index, run `codegraph uninit` from that project while the CodeGraph CLI is available.

## Development

From a checkout, run the installer tests, guide checks and Claude plugin checks.

```sh
npm test
npm run test:skills
claude plugin validate .
claude plugin test .
```

The [install workflow](.github/workflows/install-check.yml) exercises Windows, macOS, Ubuntu and a clean Linux container. See [Contributing](CONTRIBUTING.md), [License](LICENSE) and [Credits and notices](CREDITS.md).
