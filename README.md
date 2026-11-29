<div align="center">

<img src="https://raw.githubusercontent.com/Pranjal240/Graut/main/assets/graut-logo.jpg" alt="Graut logo: the 'graut bhar denge' meme" width="340">

# Graut

### Tention mat le, teri problem me graut bhar denge.

**Web development, AI development, machine learning ya kuch bhi: sabme Graut bhar denge, ye skill use karke.**<br>
Koi bhi software problem ho, usme graut bhar denge aur solve kar denge.

by **Pranjal**

[![install-check](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml/badge.svg)](https://github.com/Pranjal240/Graut/actions/workflows/install-check.yml)

```bash
npx graut-bhar-de
```

</div>

---

## Quick start

**1. Install.** Type this in a terminal (PowerShell on Windows, Terminal on macOS and Linux), not in the chat. It needs [Node.js](https://nodejs.org) 18.3 or newer.

```bash
npx graut-bhar-de
```

All **37 skills** are installed for every agent found: `graut`, which picks the right one for you, and 36 specialists. It also adds **CodeGraph**, which looks code up so your agent reads less (about 60 MB to download, no administrator rights; skip with `--no-codegraph`). Nothing else is installed, and nothing is asked.

**2. Close and reopen your agent.** Then either let Graut choose, or name the skill:

| You want | Type |
|---|---|
| Graut picks the skills | `/graut make my website look good` |
| One skill by name | `/graut impeccable audit my landing page` |
| The same in Claude Code | `/graut:graut make my website look good`, or `/graut:impeccable` |

**3. Panel in your way? Turn it off.** Claude Code shows a small Graut bar above the chat box.

| You want | Do this | To bring it back |
|---|---|---|
| Hide the bar, keep the skills | click **Hide** on the bar, or type `/graut-panel off` in Claude Code | `/graut-panel on` |
| The same, from a terminal | `npx graut-bhar-de@latest panel off` | `npx graut-bhar-de@latest panel on` |
| Turn the whole plugin off | `claude plugin disable graut@graut`, then restart Claude Code | `claude plugin enable graut@graut` |

**4. Uninstall** (removes the plugin, the panel and the skill from every agent; your own files stay):

```bash
npx graut-bhar-de@latest uninstall
```

## What Graut can do

**Bring it any problem.** Say it in a few words, in English or Hinglish. Graut works out what it needs, loads the right expertise, builds it, **checks it before calling it solved**, remembers your project, and tells you plainly when something is still needed from you. It is 37 skills, `graut` and 36 specialists, and for a job none of them covers, in any field, it searches the skills on your machine and thousands in its catalogs.

**What happens on one call:**

1. **Context first.** CodeGraph returns the code your problem touches, and what depends on it.
2. **The right specialists, all of them.** Graut loads every specialist the job needs and none it does not. A website gets design and a polish pass; a release audit gets the code, UI and risk reviews. Where your agent supports subagents, independent reviews can run side by side.
3. **Proof.** It runs a check before saying the problem is solved.

| Your problem | Specialists inside Graut | Try in Claude Code |
|---|---|---|
| Bugs, features, planning, hard debugging | Graut playbooks, `gravitas`, `gravitas-python`, `gravitas-typescript` | `/graut:graut tests fail, fix it` |
| Risky changes: login, payments, data | `gravitas-highstakes` | `/graut:gravitas-highstakes migrate my users table` |
| Websites and app design | `ui-ux-pro-max`, `impeccable`, `ui-styling`, `web-design-guidelines` | `/graut:impeccable audit my landing page` |
| Brand, logos, banners, slides | `design`, `brand`, `design-system`, `banner-design`, `slides` | `/graut:slides pitch deck for a chai shop` |
| AI apps and machine learning | Graut playbooks for AI and ML | `/graut:graut my model is 99% accurate but fails live` |
| Code review and too much code | `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help` | `/graut:ponytail-review` |
| Launch videos and explainers | `brag`, `brag-slim`, `vox-explainer`, `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use` | `/graut:brag-slim` |
| Fun and social videos | `camera-3d-captions`, `day-in-my-life`, `duo`, `p5-paint-animation`, `prod-by-claude`, `session-story`, `x-posting-license` | `/graut:duo compare two screens` |
| Turning a person's thinking into a skill | `huashu-nuwa` | `/graut:huashu-nuwa think like a great teacher` |
| Finding and safety-checking skills | `search-skill`, `skill-inspector` (with NVIDIA SkillSpector) | `/graut:skill-inspector check this skill` |
| Anything else | `find` searches, `add` brings a skill in | `npx graut-bhar-de find "kubernetes deploy"` |

Some jobs need extra tools or your own account. Graut [installs the tools when you first need them](#tools-some-skills-need): video skills need FFmpeg, image generation needs a `GEMINI_API_KEY`, and HeyGen voices need a HeyGen login. `npx graut-bhar-de doctor` shows what is missing.

The full guide follows: [install](#install), [upgrade](#upgrade-to-a-newer-version), [use](#use), [panel](#the-panel), [commands](#commands).

## Code context: less reading, fewer tokens

Every `/graut` request about code starts by asking [CodeGraph](https://github.com/colbymchenry/codegraph) (MIT, by colbymchenry) for context: one call returns the relevant source, how it connects and what depends on it, so the agent searches and reads less. It works in every agent that can run a command, with or without the Claude Code panel.

- **Installed by default** into Graut's own folder (`.graut/codegraph` in your home folder): about 60 MB to download, 280 MB on disk.
- **Needs nothing else:** no Python, FFmpeg, compiler or administrator rights. It brings its own runtime, so it only needs the Node.js and npm you already used.
- If you installed CodeGraph yourself, Graut uses yours and downloads nothing.
- If the download fails (no internet, a company proxy, a full disk), every skill still installs and works. Try again with `npx graut-bhar-de codegraph`.
- Installed through the skills installer, git copy or only the Claude Code plugin? Run `npx graut-bhar-de codegraph` once. Skip it entirely with `--no-codegraph`.
- Builds for Windows, macOS and Linux on x64 and ARM64. Alpine and other musl Linux are not tested.
- The first request in a project builds a local index in a `.codegraph` folder, kept out of git. Your code stays on your computer.
- Graut runs CodeGraph with its usage reporting and update check switched off.
- Without CodeGraph, or in a folder with no code, Graut searches and reads as usual.
- Turn it off: `npx graut-bhar-de@latest context off` (back with `context on`). Remove a project's index: `codegraph uninit` in that folder.

In Claude Code, once a project has an index, sessions are also told to ask it before searching, even when you do not call `/graut`. The panel shows how often that happened (`code index 3×`).

**Measured.** The same two questions in Claude Code without Graut and with Graut installed, nobody typing `/graut` (Claude Sonnet, one project of 342 files, two runs each):

| Question | Without Graut | With Graut |
|---|---|---|
| "What breaks if I change this function?" | 154k tokens, $0.149 | 108k tokens, $0.068 |
| "How does this feature work?" | 125k tokens, $0.180 | 162k tokens, $0.106 |

The first used about 30% fewer tokens. The second counted more tokens but cost less, because more of them were cheap cached reads. This is a small test: your numbers will differ with the question and the project. Jobs that load specialists, such as a redesign or an audit, use more tokens than a plain answer, in exchange for a more thorough result.

## Install

Type the commands in a terminal (**PowerShell** on Windows, **Terminal** on macOS and Linux), not in the chat box. Pick **one** way.

### The one command

```bash
npx graut-bhar-de
```

Only [Node.js](https://nodejs.org) 18.3 or newer is needed. On Windows, if PowerShell says *running scripts is disabled*, use `npx.cmd graut-bhar-de`. For one agent only, add `--agents antigravity` (or `codex`, `claude`, `cursor`, ...).

### The skills installer

```bash
npx skills add Pranjal240/Graut -g -s '*'
```

Choose your agents when it asks. It installs all 37 skills. It does not add the Claude Code panel.

### git clone

```bash
git clone -c core.longpaths=true https://github.com/Pranjal240/Graut.git
cd Graut
node skills/graut/scripts/graut.js
```

### Copy from GitHub

Copy **every folder inside `skills/`** into your agent's skills folder, so each ends up as `<skills folder>/<name>/SKILL.md`. Or tell your agent: *"Install every skill from https://github.com/Pranjal240/Graut into my skills folder."*

| Agent | Skills folder (in your home folder) |
|---|---|
| Antigravity | `.gemini/config/skills` |
| Codex | `.agents/skills` |
| Claude Code | `.claude/skills` |
| Gemini CLI | `.gemini/skills` |
| Cursor | `.cursor/skills` |
| OpenCode | `.config/opencode/skills` |
| Copilot CLI | `.copilot/skills` |
| Windsurf | `.codeium/windsurf/skills` |
| Kiro | `.kiro/skills` |

Folders you made yourself with the same name are never replaced by the installer; it tells you which ones it kept.

### Only inside Claude Code (type these in Claude Code)

```
/plugin marketplace add Pranjal240/Graut
/plugin install graut@graut
```

In the desktop app: click **+** beside the prompt box, **Plugins**, **Add marketplace** `Pranjal240/Graut`, then **Add plugin**.

### Tools some skills need

All 37 skills install without these. When you first use a video or design skill (`brag`, `hyperframes`, `design` and others) and something is missing:

- **In auto mode** (your agent runs commands without asking), Graut installs it and tells you what it installed.
- **Otherwise** it shows what is missing and asks you first.

| System | Installed with |
|---|---|
| Windows | winget (this accepts the package's license terms for you) |
| macOS | Homebrew (install [Homebrew](https://brew.sh) first) |
| Linux | apt, dnf, pacman or zypper, as root or with password-free `sudo`; otherwise Graut prints the command for you to run |

Graut never types a password. On some Linux and macOS systems Python refuses outside packages; Graut then prints the command instead. Node.js itself is not upgraded for you.

Check or add them yourself at any time:

```bash
npx graut-bhar-de tools brag
```

```bash
npx graut-bhar-de tools brag --install
```

`npx graut-bhar-de --full` installs everything at once. To install by hand:

<details>
<summary><b>Windows</b></summary>

```powershell
winget install --id Git.Git -e
winget install --id Python.Python.3.13 -e
winget install --id Gyan.FFmpeg.Essentials -e
winget install --id astral-sh.uv -e
```
</details>

<details>
<summary><b>macOS</b> (needs <a href="https://brew.sh">Homebrew</a>)</summary>

```bash
brew install node git python ffmpeg uv
python3 -m pip install --user --break-system-packages numpy scipy pillow google-genai
```
</details>

<details>
<summary><b>Linux</b> (Ubuntu or Debian)</summary>

```bash
sudo apt-get update && sudo apt-get install -y curl ca-certificates
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git python3 python3-pip python3-numpy python3-scipy python3-pil ffmpeg
curl -LsSf https://astral.sh/uv/install.sh | sh
python3 -m pip install --user --break-system-packages google-genai
```
</details>

Video skills need Node.js 22 or newer.

### Check it

Close and reopen your agent, then:

```bash
npx graut-bhar-de doctor
```

It lists how many skills each agent has, and which optional tools are present.

## Upgrade to a newer version

1. Close your agent.
2. Run this (same on Windows, macOS and Linux):

```bash
npx graut-bhar-de@latest upgrade
```

3. Open your agent again, then check with `npx graut-bhar-de@latest doctor`.

`upgrade` gets the newest version from npm, refreshes the global install if you have one, and installs it for every agent found. Your level, your added skills and your own files stay. It takes the same options as `install`, such as `--agents claude`. If npm says the command is not found or you still get the old version, wait a few minutes: a fresh release takes a while to appear.

| How you installed | How to upgrade |
|---|---|
| `npx` or global install | `npx graut-bhar-de@latest upgrade` |
| git clone | in the `Graut` folder: `git pull`, then `node skills/graut/scripts/graut.js` |
| Only the Claude Code plugin from GitHub | in Claude Code: `/plugin marketplace update graut`, then `/plugin update graut@graut`, then restart |

## Uninstall

```bash
npx graut-bhar-de@latest uninstall
```

This removes the skill from every agent and the Claude Code plugin, however you added it. Then close and reopen your agent: a session that was already open shows Graut until then.

Graut's own CodeGraph is removed with it. Programs you installed yourself stay; remove them if you want:

```bash
npm uninstall -g @colbymchenry/codegraph
npm uninstall -g graut-bhar-de
```

The second is only needed if you installed Graut globally.

### Other ways to install

**Install once, then use `npx graut`** (on Linux put `sudo` before the first command):

```bash
npm install -g graut-bhar-de
npx graut
```

npm only downloads the package; `npx graut` sets it up. npm does not allow a package named exactly `graut`, so the install name is `graut-bhar-de`.

**Straight from GitHub** (the newest code, before it reaches npm)

```bash
npx --yes github:Pranjal240/Graut
```

## Use

In Claude Code, with the plugin:

```text
/graut:graut tests fail, fix it
/graut:graut my model has 99% accuracy but fails in production
/graut:impeccable audit my landing page
/graut:ui-ux-pro-max design system for a chai shop
/graut:brag-slim
kya karu? my app is slow
```

Every skill can be used by name: `/graut impeccable audit my landing page` in any agent, `/impeccable` where your agent runs skills by slash command, and `/graut:impeccable` with the Claude Code plugin.

Graut stays quiet until it is needed. Questions, renames, small edits and ordinary fixes are done directly. The skill is used when you call it, and by itself for reviews and audits, website and UI work, videos, branding and high-risk changes. Only then does it speak:

| While the skill is working | Graut says |
|---|---|
| Starting a task | Tention mat le, teri problem me graut bhar denge |
| You ask "kya karu?" | Isme Graut bhar denge, and then the answer |
| It needs something from you | teri problem me graut to bhar diya, par isse kam nhi chalega (do this: ...) |
| Solved and checked | le bhai isme graut bhardiya |

## The panel

In Claude Code, Graut sits above the prompt as one line:

```text
Graut  ● full  $0.42  last $0.11  context 42%  tests 11 passed          Review  Audit  Details  Hide
```

**Hide** removes the bar (`/graut-panel on` brings it back). **Details** opens the full view (Graut remembers your choice):

```text
Graut                                                                         Compact  Hide
off  lite  [full]  ultra                                     Copy  Review  Audit  Doctor
──────────────────────────────────────────────────────────────────────────────────────────
cost                  tokens       agent time       context            tests
$0.42                 1.2M         4m 10s           42%                11 passed
last $0.11 · ⌀ $0.14  3 turns      ⌀ 1m 23s / turn  84.0k of 200.0k    after last change
```

| Button | Does |
|---|---|
| a level | changes how hard Graut works |
| Review, Audit | asks Graut to check your changes, or the whole project, and report only |
| Doctor | shows what is missing (in Details) |
| Copy | copies the session's numbers as a table (in Details) |
| Details, Compact | opens or closes the full view |
| Hide | removes the bar |

| Column | Meaning |
|---|---|
| cost | the session's total, the last turn's cost and the average per turn |
| tokens, agent time | what the panel has counted, kept when you resume the session |
| context | how full the model's memory is; from 70% it suggests `/compact` |
| code index | shown once used: how many times the code index answered instead of a search |
| reuse, callers | shown once code changes: existing functions reused, and removed ones still called |
| tests | the last test run; `rerun` after you edit code |
| skills | the Graut specialists used in this session |

The panel only watches: it adds nothing to what the model reads, except one note when you change the level. It appears after you install and restart Claude Code. If you also run the ponytail plugin you will see two panels; Graut already includes ponytail, so `claude plugin disable ponytail@ponytail` leaves only Graut's. Other agents have no panel; use `level` there.

| Level | What Graut does |
|---|---|
| `off` | Tells the agent to leave Graut alone |
| `lite` | Asks the agent to spend few tokens; the skill runs only when you call it |
| `full` | Default: spend few tokens, reuse existing code, and call the skill by itself for reviews, audits, UI work, videos, branding and risky changes. In Claude Code the session also starts with a short map of your code |
| `ultra` | Uses the skill for anything bigger than a quick edit: plan, specialists, verify, review |

Other agents: `npx graut-bhar-de level ultra --activate`.

## What install sets up

| Set up | For |
|---|---|
| The Claude Code plugin | the panel, and every skill as `/graut:<name>` |
| All 37 skills in Codex, Antigravity, Gemini CLI, Cursor, OpenCode, Copilot CLI, Windsurf and Kiro | whichever you have |
| CodeGraph, pinned version, in Graut's own folder (skip with `--no-codegraph`) | code lookup |
| With `--full`: git, uv, Python, FFmpeg, Python and Node packages, the design engine, the video tool, the security scanner | the skills that use them |
| With `--activate`: a short note in `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (old file saved as `.graut.bak`) | an always-on reminder; off by default, and an older Graut note is removed |

Two features need your own account: image generation in `design` needs a `GEMINI_API_KEY`, and HeyGen voices and avatars in `media-use` need a HeyGen login.

## Tokens

- **The cost of listing every skill.** Each skill's short description is loaded so your agent can choose it. In Claude Code that measured about 5,000 extra tokens on every step. A skill's full instructions are read only when it is used.
- **Context first.** `/graut` asks CodeGraph for the relevant code before searching and reading, and a Claude Code session in an indexed project is told to do the same.
- **Lean working rules.** Graut limits command output, reads only what the task needs and keeps replies short, without skipping checks.
- **Nothing lost.** A loaded specialist is followed in full, exactly as its author wrote it, with Graut's planning, checking and memory around it.

## Tested

Every change is checked on fresh Windows, macOS and Linux machines. The badge at the top shows the latest result.

| Checked on each system | What it covers |
|---|---|
| Install | one command, global install, git clone, the Claude Code plugin from GitHub, the `skills` CLI, 37 skills listed for each agent, upgrade, uninstall |
| All 37 skills | each in its own folder, instructions load and every script parses |
| Skill tools | design searches, tokens, brand, Tailwind setup, project detection, subtitles, video projects |
| Skills' own test suites | `ui-ux-pro-max`, `design-system`, `brand`, `ui-styling`, `brag` |
| Heavier tools | a design audit, music beat analysis, a security scan, two video renders, a code context lookup |
| Tool install on demand | a missing FFmpeg is installed with Homebrew on macOS and apt on Linux |
| The panel and installer | their own tests |

Not covered by these checks: live conversations in each agent, and features that need your own accounts (image generation, HeyGen voices and avatars).

## Something not working?

| You see | Do this |
|---|---|
| Anything unclear | `npx graut-bhar-de doctor` names what is missing and the command that fixes it |
| Only `graut` shows, not the other skills | Run `npx graut-bhar-de@latest upgrade`, then reopen your agent |
| No panel, no `/graut:` skills | Close Claude Code fully and reopen it; check `claude plugin list` shows `graut@graut` |
| `Python was not found` | Run the install again, or use `python` instead of `python3` |
| `ffmpeg` not found after installing it | Open a new terminal |
| Video render fails on first use | Run `npx --yes hyperframes@latest doctor` |

## From four words to a website

A one-line page and the prompt "make this website good" gave this (the menu items are samples, and the page says so):

<div align="center">
<img src="https://raw.githubusercontent.com/Pranjal240/Graut/main/assets/example-website.jpg" alt="A chai cart ordering page built by Graut" width="720">
</div>

## Commands

Prefix each with `npx graut-bhar-de` (or `npx graut` after the global install).

| Command | Does |
|---|---|
| `install` (default) | set up or update |
| `upgrade` | get the newest version and install it |
| `doctor` | show what is installed and missing |
| `level [name]` | show or change the level |
| `panel [on\|off]` | show or hide the Claude Code panel |
| `context <words>` | relevant code and callers for a task; `context off` stops it |
| `codegraph` | add or repair CodeGraph |
| `tools <skill>` | what a skill needs on this computer; add `--install` to install it |
| `find <words>` | search local skills and catalogs |
| `add <id>` | scan one catalog skill and give it to Graut |
| `uninstall` | remove what Graut installed |

| Option | Does |
|---|---|
| `--agents claude,codex` | only these agents |
| `--no-codegraph` | skip CodeGraph |
| `--install` | with `tools`, install what is missing |
| `--full` | also install every tool the skills can use |
| `--activate` | add an always-on note to your instruction files |
| `--no-plugin` | Claude Code: the skill only, without the plugin and panel |
| `--no-system-deps` | never install or ask about anything but the skills |
| `--allow-risky` | with `add`, add a catalog skill despite a failed or missing scan |

## Good to know

- Skills are instructions and scripts that your agent runs with your permissions.
- Some skills use the network or your API keys when you run them: `impeccable` and the HyperFrames tools download their programs, and `design` calls the image provider you give it a key for. Graut asks before any of them sends usage data.
- `session-story` and `day-in-my-life` read your local agent transcripts to make their films.

## Maintaining

```bash
npm test
npm run test:skills
claude plugin test .
```

To update a specialist, change its `sha` in [sources.json](skills/graut/sources.json), run `npm run sync`, read the diff, then commit.

## Contributing

Ask first: see [CONTRIBUTING.md](CONTRIBUTING.md). Nothing is merged without the owner's approval.

## License and credits

Graut, its playbooks, panel and installer are by Pranjal, under the MIT license. The bundled specialists are open source work by their own authors, each shipped with its license: see [CREDITS.md](CREDITS.md).
