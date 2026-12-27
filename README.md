<div align="center">

<img src="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/icon.jpg" alt="Graut, a silver chat agent surrounded by a golden energy aura" width="116">

# Graut

**One skill for the AI agent you already use**

[![Install checks](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml/badge.svg?branch=main)](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml)
&nbsp; [npm](https://www.npmjs.com/package/graut-daily-assist) · [Releases](https://github.com/Pranjal240/Graut/releases/latest)

[Install](#install) · [Examples](#examples) · [Token usage](#token-usage) · [Panel](#claude-code-panel) · [Upgrade](#upgrade) · [Uninstall](#uninstall)

</div>

Graut helps your AI agent trace bugs, build interfaces and verify changes using [36 guides](skills/graut/modules) and [four playbooks](skills/graut/playbooks).

The installer supports **OpenCode, Codex, Claude Code, Cursor, Gemini CLI, Antigravity, Copilot CLI, Windsurf and Kiro**. You can also use Graut with **Ollama** through OpenCode, or follow a playbook in **ChatGPT**.

## Install

Run once in a terminal on Windows, macOS or Linux with [Node.js](https://nodejs.org/) 18.3+.

```sh
npx graut-daily-assist
```

Restart your agent and ask **“Use Graut to fix the failing test and rerun it.”** Run `npx graut-daily-assist doctor` to verify **37/37 components** per installed agent.

<details>
<summary><b>How to start in OpenCode, Ollama, ChatGPT, Codex and other agents</b></summary>

| Where you work | How to use Graut |
|---|---|
| [OpenCode](https://opencode.ai/docs/skills/) | Run `npx graut-daily-assist --agents opencode`, reopen OpenCode and ask it to load the `graut` skill. |
| [Ollama](https://docs.ollama.com/integrations/opencode) | Install Graut for OpenCode as above. Run `ollama launch opencode`, choose a model with tool support and ask it to use Graut. |
| ChatGPT or another chat assistant | Paste the [debugging playbook](skills/graut/playbooks/debug.md) and your code or error. Ask “Apply this playbook and give me a check I can run.” For local tests, run the command and share the result. |
| [Codex](https://developers.openai.com/plugins/build/skills) | Type `$graut` followed by your task. |
| Claude Code plugin | Type `/graut:graut` followed by your task. |
| Other agents with skill support | Choose `graut` in the skill picker or use `/graut` where supported. For manual setup, copy [skills/graut](skills/graut) into the agent’s skills directory. |

If your [ChatGPT workspace supports Skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt), you can save a playbook for reuse under **Plugins → Skills → Add → Create with editor**. Local code lookup and test execution require an agent with access to your project and terminal.

</details>

<details>
<summary><b>Supported agents and install options</b></summary>

Graut detects agents automatically. To choose specific ones, run `npx graut-daily-assist --agents opencode,cursor`.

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

| Flag | Effect |
|---|---|
| `--no-codegraph` | Skip local code indexing setup, about 60 MB to download |
| `--no-plugin` | Install the plain Claude skill without the panel |
| `--no-system-deps` | Skip system tool setup |
| `--full` | Request all optional tools |
| `--activate` | Add a reminder to supported instruction files and back up existing files |

On Windows, use `npx.cmd graut-daily-assist` if PowerShell blocks `npx`.

</details>

<details>
<summary><b>Claude marketplace, GitHub, global CLI and manual setup</b></summary>

**Claude Code 2.1.275+** — run this in chat, then restart Claude Code.

```text
/plugin install graut --marketplace Pranjal240/Graut
```

On older versions, run `/plugin marketplace add Pranjal240/Graut` followed by `/plugin install graut@graut`.

**GitHub** — run `npx github:Pranjal240/Graut` with Git installed, or clone the repository.

```sh
git clone -c core.longpaths=true https://github.com/Pranjal240/Graut.git
cd Graut
node skills/graut/scripts/graut.js
```

**Global CLI** — run `npm install -g graut-daily-assist`, then `graut` and `graut doctor`.

**Manual** — copy the entire [skills/graut](skills/graut) folder to the location above, or use `npx skills add Pranjal240/Graut -g -s graut`. For manual or plugin-only installs, add local lookup with `npx graut-daily-assist codegraph`. Restart your agent.

</details>

## Examples

**Debugging.** The cart charged for one item when the quantity was zero. Fixing the fallback made all three tests pass.

<p align="center">
  <img src="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/readme/cart.png" width="760" alt="Worked example showing how quantity ?? 1 preserves zero and fixes the failing cart test">
</p>

**Design.** The prompt “make this website good” turned a one-line chai page into a menu with quantity controls and a copyable order.

<p align="center">
  <img src="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/example-website.jpg" width="480" alt="Chai Cart demo with three teas, quantity controls and an order summary">
</p>

<details>
<summary><b>More prompts to try</b></summary>

- Use Graut to review my diff for broken callers and missing tests.
- Check my mobile checkout with Graut’s `impeccable` guide.
- Trace why my assistant cites the wrong document.
- Check my validation split for data leakage.
- Turn this release into a short product demo.

</details>

## Token usage

Graut asks CodeGraph for relevant functions and callers. In Graut 2.0, looking up `uninstall` returned **780 tokens** versus **9,812** for the whole CLI file. That saved **9,032 tokens** on this lookup. Full-session savings vary.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/readme/context.png">
  <img width="740" src="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/readme/context.gif" alt="Input tokens for the full CLI file, 9,812. CodeGraph returned 909 for doctor, 780 for uninstall and 530 for upgrade.">
</picture>
</p>

<details>
<summary><b>How we measured this and what full sessions cost</b></summary>

On Windows with [Graut 2.0.0](https://github.com/Pranjal240/Graut/tree/0a9b4ee54eedbe42218e3ed5901753b4e37b510a) and CodeGraph 1.6.4, build the index once with `node skills/graut/scripts/graut.js context uninstall`. Repeat for `doctor`, `uninstall` and `upgrade`. Count each trimmed result and the full [CLI file](skills/graut/scripts/graut.js) using LF line endings and `js-tiktoken` 1.0.21 with `cl100k_base`.

An [earlier Claude Sonnet experiment](https://github.com/Pranjal240/Graut/blob/6ea38bf3549cc6d366152dc01a9006ee2eecbc96/README.md#code-context-less-reading-fewer-tokens) ran two questions twice per setup on a 342-file project.

| Task | Without Graut | With Graut | Cost |
|---|---:|---:|---:|
| Trace affected callers | 154k tokens | 108k | $0.149 → $0.068 |
| Explain a feature | 125k tokens | 162k | $0.180 → $0.106 |

Cached reads helped lower the second session’s cost even as token usage rose.

</details>

## Claude Code panel

Open **Details** to see cost, tokens, time, context and test results. **Review** checks your changes. **Audit** checks the whole project.

![Claude Code panel preview with sample usage and test results](https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/readme/panel.png)

<details>
<summary><b>Levels, controls and troubleshooting</b></summary>

| Goal | Command |
|---|---|
| Hide or restore the panel | `/graut-panel off` or `/graut-panel on` |
| Choose a level | `npx graut-daily-assist level lite` |
| Look up code | `npx graut-daily-assist context "createOrder"` |
| Pause or resume lookup | `npx graut-daily-assist context off` or `npx graut-daily-assist context on` |
| Check a guide’s tools | `npx graut-daily-assist tools brag` |
| Install missing tools | `npx graut-daily-assist tools brag --install` |
| Search or add guides | `npx graut-daily-assist find "pdf tables"` then `npx graut-daily-assist add <id>` |

Use `lite` for short replies, `full` for automatic guide selection (default), `ultra` for deeper planning and review, or `off` to keep Graut idle.

If the panel is missing, check `claude plugin list` for `graut@graut`. Some video guides need Node.js 22+ and FFmpeg. See [tool requirements](skills/graut/needs.json) or run `npx graut-daily-assist --help`.

</details>

## Upgrade

Close your agents and run the latest npm installer.

```sh
npx graut-daily-assist@latest
```

For GitHub `main`, use `npx graut-daily-assist upgrade` with Git installed. Repeat your preferred install flags, reopen your agents and run `npx graut-daily-assist doctor`.

<details>
<summary><b>Upgrade other installations</b></summary>

- **Global CLI** — run `npm install -g graut-daily-assist@latest`, then `graut` and `graut doctor`.
- **Claude marketplace** — run `claude plugin marketplace update graut`, then `claude plugin update graut@graut`.
- **Git checkout** — run `git pull --ff-only`, then `node skills/graut/scripts/graut.js`.
- **Manual copy** — save local edits and replace the complete `graut` folder.

The installer migrates managed 1.x guides into one Graut skill. Restart your agent after updating.

</details>

## Uninstall

Close your agents. To remove all managed installations and shared Graut data, including downloaded guides, run this command.

```sh
npx graut-daily-assist uninstall
```

To remove **only one agent’s copy**, add `--agents codex`. Restart the affected agent and confirm Graut is gone.

<p align="center">
  <img src="https://raw.githubusercontent.com/Pranjal240/Graut/v2.0.1/assets/readme/answer.png" width="680" alt="Verified example of removing Graut from Codex while Cursor retains all 37 components">
</p>

<details>
<summary><b>Remove the global CLI, marketplace plugin or manual copy</b></summary>

- **Global CLI** — after agent cleanup, run `npm uninstall -g graut-daily-assist`.
- **Claude marketplace** — run `claude plugin uninstall graut@graut`, then `claude plugin marketplace remove graut`. Verify with `claude plugin list`.
- **Manual copy** — remove the `graut` folder you copied.
- **Skills CLI** — run `npx skills remove graut -g` and select the hosts.

Shared tools and project memory can remain. Run `codegraph uninit` inside a project to remove its local index.

</details>

<details>
<summary><b>Development checks</b></summary>

Run these from the repository root.

```sh
npm test
npm run test:skills
claude plugin validate .
claude plugin test .
```

</details>

---

[Contributing](CONTRIBUTING.md) · [Install checks](.github/workflows/install-check.yml) · [License](LICENSE) · [Credits](CREDITS.md)
