<div align="center">

<img src="https://raw.githubusercontent.com/Pranjal240/Graut/main/assets/icon.jpg" alt="Grey Graut agent surrounded by a yellow aura" width="144">

# Graut

</div>

Graut is a coding-agent skill that plans a change, finds the relevant code, builds it and checks the result. Give it a task in your own words. It draws on 36 internal guides for engineering, debugging, design, AI, machine learning and media.

## Install once

Run this in a terminal with Node.js 18.3 or newer.

~~~sh
npx graut-daily-assist
~~~

Restart your agent and enter `/graut fix the failing tests`. In Claude Code use `/graut:graut fix the failing tests`. You can also name a focus, for example `/graut impeccable review my landing page`.

The installer supports Windows, macOS and Linux. It detects Claude Code, Codex, Antigravity, Gemini CLI, Cursor, OpenCode, Copilot CLI, Windsurf and Kiro. Select a single host with `--agents codex`. On Windows, `npx.cmd` works when PowerShell blocks the npx script.

The default setup installs one Graut skill with its guides. It also installs CodeGraph for local code lookup when needed. Use `--no-codegraph` to skip that download. Additional tools such as FFmpeg and Python are installed when requested. Use `--activate` to add a persistent Graut reminder to your agent instructions.

## Use Graut

| Task | Example |
|---|---|
| Debugging | `/graut trace the error when saving a profile and verify the fix` |
| Interface design | `/graut improve the checkout on small screens` |
| Code review | `/graut review the changes since the last release` |
| Machine learning | `/graut check my validation split for data leakage` |

Claude Code includes a session panel with usage, code lookups and test results. Use `/graut-panel off` to hide it. The four working levels are off, lite, full and ultra. Full is the default.

## Manage the installation

Append a command to `npx graut-daily-assist`.

| Command | Action |
|---|---|
| `doctor` | Check the installed skill, its guides and optional tools |
| `upgrade` | Install the current GitHub version |
| `level lite` | Change the working level |
| `panel on` | Show the Claude Code panel |
| `context <topic>` | Look up relevant code |
| `tools <module>` | List a guide's requirements. Add `--install` to install missing tools |
| `find <topic>` | Search local skills and bundled catalogs |
| `add <id>` | Scan and add a catalog entry |
| `uninstall` | Remove Graut-managed files |

With Git installed, you can also run `npx github:Pranjal240/Graut` to install directly from the repository. For a manual install, copy the entire `skills/graut` folder into your agent's skills directory. In Claude Code 2.1.275 or later, you can install the plugin directly.

~~~text
/plugin install graut --marketplace Pranjal240/Graut
~~~
 Hosts with a previous plain installation can rerun the installer to migrate Graut-managed copies.

## Development

Run `npm test`, `npm run test:skills`, `claude plugin validate .` and `claude plugin test .` from the repository root. The install workflow exercises Windows, macOS and Linux.

See [LICENSE](LICENSE) for Graut's license and [Credits and notices](CREDITS.md) for the projects that informed Graut and the components distributed with it.
