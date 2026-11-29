#!/usr/bin/env node
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseArgs } = require('util');
const { run, works, shell, npm, ensureTool, fixFor, TOOLS, hasTool, prepare, report, installCodeGraph, needsOf } = require('./setup.js');
const { buildMap } = require('./map.js');
const { context, installed: hasCodeGraph, installedByUser, indexedRoot, real, INSTALL: CODEGRAPH_COMMAND } = require('./context.js');

const SKILL_DIR = path.dirname(__dirname);
// The npm package or clone this script runs from; it also holds the Claude Code plugin.
const PACKAGE = path.join(SKILL_DIR, '..', '..');
// Graut and every specialist are folders side by side, so each agent lists them all.
const SKILLS = path.dirname(SKILL_DIR);
const TAG = 'Pranjal240/Graut'; // written into the marker of everything Graut installs
// GRAUT_HOME points everything at a sandbox (used by tests); agent env overrides are ignored then.
const HOME = process.env.GRAUT_HOME || os.homedir();
const env = (name) => (process.env.GRAUT_HOME ? undefined : process.env[name]);
const at = (...p) => path.join(HOME, ...p);
const CLAUDE = env('CLAUDE_CONFIG_DIR') || at('.claude');
const CODEX = env('CODEX_HOME') || at('.codex');
const CONFIG = env('XDG_CONFIG_HOME') || at('.config');
const VENDOR = at('.graut', 'vendor');
const ADDED = at('.graut', 'packs'); // catalog skills the user added; only Graut reads this folder
const STAGE = at('.graut', 'staging');
const PLUGIN = at('.graut', 'plugin'); // the copy Claude Code loads the plugin from
const CREATED = at('.graut', 'created.txt'); // files made outside Graut's folders, removed on uninstall
const MANIFEST = process.env.GRAUT_SOURCES || path.join(SKILL_DIR, 'sources.json');
const CMD = 'npx graut-bhar-de';

const SAY = {
  start: 'Tention mat le, teri problem me graut bhar denge',
  need: (what) => `teri problem me graut to bhar diya, par isse kam nhi chalega (do this: ${what})`,
  done: 'le bhai isme graut bhardiya',
  help: 'Isme Graut bhar denge',
};

// detect: paths that prove the agent exists. memory: global instruction file, loaded every session.
const AGENTS = {
  claude: { detect: [CLAUDE], skills: path.join(CLAUDE, 'skills'), memory: path.join(CLAUDE, 'CLAUDE.md') },
  codex: { detect: [CODEX], skills: at('.agents', 'skills'), memory: path.join(CODEX, 'AGENTS.md') },
  antigravity: {
    detect: ['antigravity', 'antigravity-cli', 'antigravity-ide'].map((d) => at('.gemini', d)),
    skills: at('.gemini', 'config', 'skills'),
    memory: at('.gemini', 'GEMINI.md'),
  },
  gemini: { detect: [at('.gemini', 'settings.json')], skills: at('.gemini', 'skills'), memory: at('.gemini', 'GEMINI.md') },
  cursor: { detect: [at('.cursor')], skills: at('.cursor', 'skills') },
  opencode: { detect: [path.join(CONFIG, 'opencode')], skills: path.join(CONFIG, 'opencode', 'skills') },
  copilot: { detect: [at('.copilot')], skills: at('.copilot', 'skills') },
  windsurf: { detect: [at('.codeium', 'windsurf')], skills: at('.codeium', 'windsurf', 'skills') },
  kiro: { detect: [at('.kiro')], skills: at('.kiro', 'skills') },
};

const BLOCK_RE = /<!-- graut:start -->[\s\S]*?<!-- graut:end -->(\r?\n)?/;
// How hard Graut works. The panel in Claude Code and the `level` command both write this file.
const LEVELS = ['off', 'lite', 'full', 'ultra'];
const LEVEL_FILE = at('.graut', 'level');
// "off" hides the Claude Code panel; the panel's Hide button and /graut-panel write the same file.
const PANEL_FILE = at('.graut', 'panel');
const savedLevel = () => {
  const text = fs.existsSync(LEVEL_FILE) ? fs.readFileSync(LEVEL_FILE, 'utf8').trim() : '';
  return LEVELS.includes(text) ? text : 'full';
};
// The always-on note for an agent at a level; none when Graut is off.
const block = (level) => {
  if (level === 'off') return '';
  const rules = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, 'levels.json'), 'utf8'));
  return `<!-- graut:start -->\n## Graut\n${rules[level]}\n<!-- graut:end -->`;
};

const loadManifest = () => JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const coreNames = (manifest) => manifest.sources.flatMap((s) => Object.keys(s.skills || {}));
const have = (dir, names) => names.filter((n) => fs.existsSync(path.join(dir, n, 'SKILL.md')));
// Claude installed Graut as a plugin and already has it; a second copy would list it twice.
const isPlugin = () => SKILL_DIR.startsWith(path.join(CLAUDE, 'plugins') + path.sep);

function git(dir, ...args) {
  const r = run('git', ['-C', dir, ...args]);
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${(r.stderr || String(r.error)).trim()}`);
  return r.stdout.trim();
}

// Sparse, shallow download of exactly the pinned commit.
function fetchSource(source, paths) {
  const dir = path.join(VENDOR, source.id);
  const url = /^[\w.-]+\/[\w.-]+$/.test(source.repo) ? `https://github.com/${source.repo}.git` : source.repo;
  try {
    // a download that a temporary-file cleaner has half removed is started again
    if (!works('git', ['--git-dir', path.join(dir, '.git'), 'rev-parse', '--git-dir'])) {
      remove(dir);
      fs.mkdirSync(dir, { recursive: true });
      git(dir, 'init', '-q');
      git(dir, 'remote', 'add', 'origin', url);
      git(dir, 'config', 'core.autocrlf', 'false');
      git(dir, 'config', 'core.symlinks', 'false');
      git(dir, 'config', 'core.longpaths', 'true');
    }
    git(dir, 'remote', 'set-url', 'origin', url);
    git(dir, 'sparse-checkout', 'set', '--no-cone', '/LICENSE*', '/NOTICE*', ...paths.map((p) => `/${p}`));
    const head = run('git', ['-C', dir, 'rev-parse', '--verify', '-q', 'HEAD']).stdout.trim();
    if (head !== source.sha) {
      git(dir, 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', source.sha);
      git(dir, 'checkout', '-q', '--force', '--detach', source.sha);
    }
    const missing = paths.filter((p) => !fs.existsSync(path.join(dir, p)));
    if (missing.length) throw new Error(`not found upstream: ${missing.join(', ')}`);
    return dir;
  } catch (error) {
    // A half-made download is removed; an earlier good one (with a commit) is kept.
    if (!works('git', ['-C', dir, 'rev-parse', '--verify', '-q', 'HEAD'])) remove(dir);
    throw error;
  }
}

// Windows can refuse for a moment to delete a large folder, so removal is retried.
const remove = (target) => fs.rmSync(target, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
const noLinks = (file) => !fs.lstatSync(file).isSymbolicLink();

// Builds one skill folder from a downloaded source.
function stageSkill(source, repoDir, name, from) {
  const stage = path.join(STAGE, source.id, name);
  remove(stage);
  fs.mkdirSync(stage, { recursive: true });
  for (const item of [].concat(from)) {
    const to = Array.isArray(from) ? path.join(stage, path.basename(item)) : stage;
    fs.cpSync(path.join(repoDir, item), to, { recursive: true, filter: noLinks });
  }
  for (const file of fs.readdirSync(repoDir)) {
    if (/^(LICENSE|NOTICE)/i.test(file)) fs.cpSync(path.join(repoDir, file), path.join(stage, `UPSTREAM-${file}`));
  }
  return stage;
}

// A package published from Windows loses the "runnable" flag, which macOS and Linux need
// to start a script directly. Every file that begins with #! gets it back.
function makeRunnable(dir) {
  if (process.platform === 'win32' || !fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') makeRunnable(file);
    } else if (entry.isFile()) {
      const start = Buffer.alloc(2);
      const handle = fs.openSync(file, 'r');
      fs.readSync(handle, start, 0, 2, 0);
      fs.closeSync(handle);
      if (start.toString() === '#!') fs.chmodSync(file, 0o755);
    }
  }
}

// A copy of one of Graut's skills made by another tool (the skills installer, a copy from GitHub):
// Graut's own folder holds its script, and every bundled specialist a license file with this name.
const isGrautCopy = (dir) =>
  fs.existsSync(path.join(dir, 'scripts', 'graut.js')) ||
  (fs.statSync(dir).isDirectory() && fs.readdirSync(dir).some((file) => file.startsWith('UPSTREAM-LICENSE')));
// Never overwrites a folder the user made: it has neither Graut's marker nor Graut's files.
const isUsers = (dest) => fs.existsSync(dest) && !fs.existsSync(path.join(dest, '.graut')) && !isGrautCopy(dest);

function place(from, dest, tag) {
  if (path.resolve(from) === path.resolve(dest) || isUsers(dest)) return 'kept';
  remove(dest);
  fs.cpSync(from, dest, { recursive: true, filter: noLinks });
  fs.writeFileSync(path.join(dest, '.graut'), `${tag}\n`);
  return 'installed';
}

// Puts every skill into one agent's skills folder. Returns what is there now and what was left alone.
function placeSkills(folder, names) {
  const ready = [];
  const kept = [];
  for (const name of ['graut', ...names]) {
    const from = name === 'graut' ? SKILL_DIR : path.join(SKILLS, name);
    const dest = path.join(folder, name);
    if (!fs.existsSync(path.join(from, 'SKILL.md'))) continue; // reported as missing from this copy
    if (place(from, dest, TAG) === 'installed' || path.resolve(from) === path.resolve(dest)) {
      if (name === 'graut') pinPaths(dest);
      ready.push(dest);
    } else kept.push(name);
  }
  return { ready, kept };
}

// Writes an installed skill's own folder into its instructions: a model that has to work the path
// out sometimes gets it wrong, and then runs without its tools.
function pinPaths(skillDir) {
  const file = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(file)) return;
  const folder = path.resolve(skillDir).split(path.sep).join('/');
  const text = fs
    .readFileSync(file, 'utf8')
    .replace(/`<GRAUT>` is the folder of this [^\n]*Use its full path\./, () => `The Graut folder is \`${folder}\`.`)
    .split('<GRAUT>')
    .join(folder);
  fs.writeFileSync(file, text);
}

// Removes folders an earlier Graut install made, never the user's own.
function removeOurs(skillsDir, names) {
  return names.filter((name) => {
    const marker = path.join(skillsDir, name, '.graut');
    if (!fs.existsSync(marker) || fs.readFileSync(marker, 'utf8').trim() !== TAG) return false;
    remove(path.join(skillsDir, name));
    return true;
  }).length;
}

// Whether Claude Code has a plugin switched on.
function pluginOn(id) {
  try {
    return JSON.parse(read(path.join(CLAUDE, 'settings.json'))).enabledPlugins?.[id] === true;
  } catch {
    return false; // no settings file, or one that is not plain JSON
  }
}

// Whether Claude Code knows a plugin at all, switched on or off.
function pluginKnown(id) {
  try {
    return id in (JSON.parse(read(path.join(CLAUDE, 'settings.json'))).enabledPlugins || {});
  } catch {
    return false;
  }
}

// Claude Code's own command, pointed at the sandbox during tests.
const claude = (...args) =>
  shell('claude', args, {
    env: process.env.GRAUT_HOME ? { ...process.env, CLAUDE_CONFIG_DIR: CLAUDE } : process.env,
    timeout: 300000,
  });

// Installs Graut as a Claude Code plugin: the panel, the direct /graut:<skill> commands and the skill.
function installPlugin() {
  if (!fs.existsSync(path.join(PACKAGE, '.claude-plugin', 'plugin.json'))) return false;
  if (claude('--version').status !== 0) return false;
  if (path.resolve(PACKAGE) !== path.resolve(PLUGIN)) {
    remove(PLUGIN);
    for (const part of ['.claude-plugin', 'assets', 'hooks', 'skills', 'types', 'README.md', 'LICENSE']) {
      const from = path.join(PACKAGE, part);
      if (fs.existsSync(from)) fs.cpSync(from, path.join(PLUGIN, part), { recursive: true, filter: noLinks });
    }
  }
  pinPaths(path.join(PLUGIN, 'skills', 'graut'));
  claude('plugin', 'marketplace', 'remove', 'graut'); // an older source of the same name would win
  if (claude('plugin', 'marketplace', 'add', PLUGIN).status !== 0) return false;
  claude('plugin', 'install', 'graut@graut');
  return /graut@graut/.test(claude('plugin', 'list').stdout || '');
}

function pickAgents(list) {
  if (list) {
    const names = list.split(',').map((s) => s.trim()).filter(Boolean);
    const unknown = names.filter((n) => !AGENTS[n]);
    if (unknown.length || !names.length) {
      throw new Error(`unknown agent "${unknown.join(', ')}". Choose from: ${Object.keys(AGENTS).join(', ')}`);
    }
    return names;
  }
  // an agent counts when it is on this machine, or when Graut was already put there (--agents)
  const found = Object.keys(AGENTS).filter((n) =>
    [...AGENTS[n].detect, path.join(AGENTS[n].skills, 'graut', '.graut')].some((p) => fs.existsSync(p))
  );
  return found.length ? found : ['codex']; // ~/.agents/skills is the shared fallback
}

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
const isActive = (file) => BLOCK_RE.test(read(file));

function deactivate(file) {
  if (isActive(file)) fs.writeFileSync(file, read(file).replace(BLOCK_RE, ''));
}

function activate(file, level) {
  const text = block(level);
  if (!text) return deactivate(file);
  const old = read(file);
  if (old && !BLOCK_RE.test(old)) fs.copyFileSync(file, `${file}.graut.bak`);
  const next = BLOCK_RE.test(old)
    ? old.replace(BLOCK_RE, () => `${text}\n`)
    : `${old}${old && !old.endsWith('\n') ? '\n' : ''}${text}\n`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, next);
}

// `graut level` shows the level; `graut level ultra` changes it for every agent.
function level(name, opts) {
  if (!name) {
    console.log(`Graut level: ${savedLevel()} (choose from ${LEVELS.join(', ')})`);
    return 0;
  }
  if (!LEVELS.includes(name)) throw new Error(`unknown level "${name}". Choose from: ${LEVELS.join(', ')}`);
  fs.mkdirSync(path.dirname(LEVEL_FILE), { recursive: true });
  fs.writeFileSync(LEVEL_FILE, `${name}\n`);
  for (const agent of pickAgents(opts.agents)) {
    const { memory } = AGENTS[agent];
    // Only a file that already holds Graut's note is edited, unless the user asks with --activate.
    if (agent === 'claude' && pluginKnown('graut@graut')) {
      deactivate(memory); // the plugin's session start reads the new level
    } else if (memory && (isActive(memory) || opts.activate)) {
      activate(memory, name);
      console.log(`${agent}: ${memory} updated`);
    }
  }
  console.log(`Graut level: ${name}\n\n${SAY.done}`);
  return 0;
}

// `graut panel off` hides the panel above the prompt; the skills keep working.
function panel(name) {
  if (!name) {
    console.log(`Graut panel: ${read(PANEL_FILE).trim() === 'off' ? 'off' : 'on'} (choose on or off)`);
    return 0;
  }
  if (name !== 'on' && name !== 'off') throw new Error(`unknown panel setting "${name}". Choose on or off`);
  fs.mkdirSync(path.dirname(PANEL_FILE), { recursive: true });
  fs.writeFileSync(PANEL_FILE, `${name}\n`);
  console.log(`Graut panel: ${name}. An open Claude Code session changes at your next message.\n\n${SAY.done}`);
  return 0;
}

// `graut context "<words>"` gathers code context; `graut context off` stops it everywhere.
function gather(words) {
  const file = at('.graut', 'context');
  if (words.length === 1 && (words[0] === 'on' || words[0] === 'off')) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${words[0]}\n`);
    console.log(`Graut code context: ${words[0]}.\n\n${SAY.done}`);
    return 0;
  }
  if (read(file).trim() === 'off') {
    console.log('No code context: the user switched it off. Search and read the files you need instead.');
    return 0;
  }
  return context(words.join(' '), { home: HOME });
}

function findScanner() {
  if (works('skillspector', ['--help'])) return 'skillspector';
  const r = run('uv', ['tool', 'dir', '--bin']);
  if (r.status !== 0) return null;
  const bin = path.join(r.stdout.trim(), process.platform === 'win32' ? 'skillspector.exe' : 'skillspector');
  return fs.existsSync(bin) ? bin : null;
}

function ensureScanner(manifest) {
  const found = findScanner();
  if (found || !works('uv', ['--version'])) return found;
  const source = manifest.sources.find((s) => s.id === manifest.scanner);
  if (!source) return null;
  console.log('\nInstalling SkillSpector (security scanner) ...');
  run('uv', ['tool', 'install', '--python', '3.13', `git+https://github.com/${source.repo}.git@${source.sha}`], {
    stdio: 'inherit',
  });
  return findScanner();
}

// Code lookup is on by default. A failure is reported and never stops the install.
function addCodeGraph() {
  if (installCodeGraph()) return true;
  console.log(`CodeGraph could not be added just now. Every skill still works. Try again with: ${CODEGRAPH_COMMAND}`);
  return false;
}

async function install(opts) {
  console.log(`\n${SAY.start}\n`);
  // Only the skills are installed by default; --full adds every tool they can use.
  const full = Boolean(opts.full) && !opts['no-system-deps'];
  const todo = [];

  const manifest = loadManifest();
  const names = coreNames(manifest);
  const agents = pickAgents(opts.agents);
  console.log(`Agents: ${agents.join(', ')}`);
  const bundled = have(SKILLS, names);
  if (bundled.length < names.length) {
    todo.push(`${names.length - bundled.length} skills are missing from this copy; run: ${CMD}`);
  }

  const failed = [];
  const ready = []; // every skill folder installed, for the tools some of them need
  let plugin = false;
  for (const agent of agents) {
    const { skills, memory } = AGENTS[agent];
    try {
      if (agent === 'claude' && isPlugin()) {
        console.log('claude: Graut is already installed as a plugin');
        ready.push(...['graut', ...bundled].map((n) => path.join(SKILLS, n)));
      } else if (agent === 'claude' && !opts['no-plugin'] && installPlugin()) {
        plugin = true;
        removeOurs(skills, ['graut', ...names]); // the plugin brings the skills; copies would list them twice
        console.log(`claude: Graut plugin installed with the panel and ${bundled.length + 1} skills`);
        ready.push(...['graut', ...bundled].map((n) => path.join(PLUGIN, 'skills', n)));
      } else {
        const placed = placeSkills(skills, names);
        ready.push(...placed.ready);
        console.log(`${agent}: ${placed.ready.length} skills installed in ${skills}`);
        if (placed.kept.length) console.log(`${agent}: kept your own folders, not replaced: ${placed.kept.join(', ')}`);
        if (agent === 'claude' && !opts['no-plugin']) {
          todo.push('for the panel, in Claude Code run: /plugin marketplace add Pranjal240/Graut then /plugin install graut@graut');
        }
      }
      // Instruction files are the user's. A note goes in only on request; an older one comes out.
      if (memory) {
        if (opts.activate && !(agent === 'claude' && (plugin || isPlugin()))) activate(memory, savedLevel());
        else deactivate(memory);
      }
    } catch (error) {
      failed.push(`${agent}: ${error.message}`);
    }
  }
  ready.forEach(makeRunnable);

  if (full) {
    const remember = (file) => {
      fs.mkdirSync(path.dirname(CREATED), { recursive: true });
      fs.appendFileSync(CREATED, `${file}\n`);
    };
    todo.push(...Object.keys(TOOLS).filter((t) => !ensureTool(t, true)).map(fixFor));
    todo.push(...prepare(ready, remember));
    ensureScanner(manifest);
  }
  if (!opts['no-system-deps'] && !opts['no-codegraph']) addCodeGraph();

  for (const line of failed) console.log(`Failed: ${line}`);
  if (failed.length) todo.push('fix the failures above and run install again');
  if (plugin && pluginOn('ponytail@ponytail')) {
    console.log('\nGraut already includes ponytail. To see only the Graut panel: claude plugin disable ponytail@ponytail');
  }
  if (!full) {
    const extras = Object.keys(TOOLS).filter((t) => !hasTool(t)).map((t) => `  ${t} (${TOOLS[t][5]}): ${fixFor(t)}`);
    if (extras.length) console.log(`\nOptional, only for the skills that use them:\n${extras.join('\n')}`);
  }
  if (read(at('.graut', 'context')).trim() !== 'off' && hasCodeGraph()) {
    console.log('\nCode context is on: Graut asks CodeGraph for the code a task needs, so your agent searches and reads less.');
  }
  console.log(`\n${todo.length ? SAY.need(todo.join(' ; ')) : SAY.done}`);
  console.log('Restart your agent to load Graut. Then type /graut and your problem, or /graut and a skill name.');
  if (plugin) console.log('In Claude Code: /graut:graut for anything, or one skill directly, such as /graut:impeccable.');
  return failed.length ? 1 : 0;
}

// Fetches the newest release from npm and installs it over this one, with the same options.
function upgrade(opts) {
  if (opts.agents) pickAgents(opts.agents); // refuses unknown names before they reach a command line
  const away = { cwd: os.tmpdir(), timeout: 600000 }; // inside a Graut clone, npx would run the clone
  const latest = npm('npm', ['view', 'graut-bhar-de', 'version', '--prefer-online'], away).stdout?.trim();
  if (!/^\d+\.\d+\.\d+$/.test(latest || '')) throw new Error(`check your connection, then run: ${CMD} upgrade`);
  console.log(`Newest Graut on npm: ${latest}`);
  const target = `graut-bhar-de@${latest}`;
  const show = { ...away, stdio: 'inherit' };
  // a global install would otherwise keep `npx graut` on the old version
  const stale =
    npm('npm', ['ls', '-g', 'graut-bhar-de', '--depth=0'], away).status === 0 &&
    npm('npm', ['install', '-g', target], show).status !== 0;
  const flags = Object.entries(opts).flatMap(([key, value]) => (value === true ? [`--${key}`] : [`--${key}`, value]));
  const { status } = npm('npx', ['--yes', target, 'install', ...flags], { ...show, timeout: undefined });
  const admin = process.platform === 'win32' ? '' : 'sudo ';
  if (stale) console.log(`\n${SAY.need(`${admin}npm install -g ${target}`)}`);
  return status === 0 && !stale ? 0 : 1;
}

function uninstall(opts) {
  const agents = opts.agents ? pickAgents(opts.agents) : Object.keys(AGENTS);
  let removed = 0;
  for (const agent of agents) {
    const { skills, memory } = AGENTS[agent];
    for (const name of fs.existsSync(skills) ? fs.readdirSync(skills) : []) {
      if (fs.existsSync(path.join(skills, name, '.graut'))) {
        remove(path.join(skills, name));
        removed++;
      }
    }
    if (memory) deactivate(memory);
  }
  if (agents.includes('claude') && (fs.existsSync(PLUGIN) || pluginKnown('graut@graut'))) {
    claude('plugin', 'uninstall', 'graut@graut');
    claude('plugin', 'marketplace', 'remove', 'graut');
    remove(PLUGIN);
    remove(path.join(CLAUDE, 'plugins', 'cache', 'graut')); // Claude Code leaves old copies here
    console.log('Removed the Claude Code plugin.');
  }
  if (!opts.agents) {
    for (const file of read(CREATED).split('\n').filter((f) => path.basename(f) === 'python3.exe')) {
      remove(file);
    }
    remove(at('.graut'));
  }
  console.log(`Removed ${removed} skill folders Graut installed. Your own skills were not touched.`);
  console.log('Tools and Python packages stay, because other programs may use them.');
  if (installedByUser()) console.log('A CodeGraph you installed yourself stays. To remove it: npm uninstall -g @colbymchenry/codegraph');
  console.log('Close and reopen your agent: a session that is already open shows Graut until then.');
  return 0;
}

function doctor(opts) {
  const names = coreNames(loadManifest());
  const all = ['graut', ...names];
  const folders = [];
  const lines = [];
  const bare = []; // agents found on this machine that Graut is not installed for
  let absent = 0;
  for (const agent of pickAgents(opts.agents)) {
    const asPlugin = agent === 'claude' && (isPlugin() || fs.existsSync(PLUGIN));
    const dir = asPlugin ? (isPlugin() ? SKILLS : path.join(PLUGIN, 'skills')) : AGENTS[agent].skills;
    const found = have(dir, ['graut']).length ? have(dir, all) : [];
    if (!found.length && !opts.agents) {
      bare.push(agent);
      continue;
    }
    absent += all.length - found.length;
    folders.push(...found.map((n) => path.join(dir, n)));
    lines.push(`${agent}: ${found.length}/${all.length} skills${asPlugin ? ' (plugin, with the panel)' : ''}`);
  }
  report(folders); // tools are optional: they never make the check fail
  if (!lines.length) absent += 1; // installed nowhere
  else if (bare.length) lines.push(`note    not installed for ${bare.join(', ')} (add with: ${CMD} --agents ${bare.join(',')})`);
  console.log(`\n${lines.join('\n')}`);
  console.log(`\n${absent ? SAY.need(`run: ${CMD}`) : SAY.done}`);
  return absent ? 1 : 0;
}

// Claude Code runs this when a session starts. Silent if CLAUDE.md already says the same.
// What Claude Code hears at session start: the note and a map of the code that already exists.
function hook() {
  const level = savedLevel();
  const text = block(level);
  // The skill is still listed at "off", so the model has to be told to leave it alone.
  if (!text) {
    console.log('Graut is switched off: do not use the graut skill unless the user asks for it.');
    return 0;
  }
  if (!read(AGENTS.claude.memory).includes(text)) console.log(text);
  const here = real(process.cwd());
  // Where an index already exists, asking it first costs less than searching, with or without the skill.
  if (level !== 'lite' && read(at('.graut', 'context')).trim() !== 'off' && indexedRoot(here, HOME)) {
    const script = path.join(SKILL_DIR, 'scripts', 'graut.js').split(path.sep).join('/');
    console.log(
      `This project has a code index. For how code works or what depends on it, run \`node "${script}" context "<symbol or file names>"\` (or codegraph_explore) before searching, and treat its output as already read.`
    );
  }
  // ponytail prints the same map; a home folder or a drive is not a project and is too big to walk
  if (level === 'lite' || pluginOn('ponytail@ponytail') || here === real(HOME) || here === path.parse(here).root) return 0;
  try {
    const map = buildMap(here);
    if (map) console.log(map);
  } catch {
    // a folder that cannot be listed must not break the start of a session
  }
  return 0;
}

// Skill and catalog text is untrusted: strip terminal control characters before printing.
const clean = (text) => String(text || '').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ').trim().slice(0, 160);

function readLibrary(id, file) {
  const full = path.join(SKILL_DIR, 'library', id, file);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
}

// Every skill already on this machine: Graut's packs, added ones, all agents and this project.
function localSkills() {
  const project = ['.claude', '.agents', '.agent'].map((d) => path.resolve(d, 'skills'));
  const dirs = [SKILLS, ADDED, ...project, ...Object.values(AGENTS).map((a) => a.skills)];
  const found = new Map();
  for (const dir of dirs) {
    for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      const file = path.join(dir, name, 'SKILL.md');
      if (name === 'graut' || !fs.existsSync(file)) continue;
      const head = fs.readFileSync(file, 'utf8').split(/^---\s*$/m)[1] || '';
      // description may continue on indented lines
      const text = /^description:[ \t]*[>|]?-?(.*(?:\r?\n[ \t]+.*)*)/m.exec(head);
      const description = text ? text[1].replace(/\s+/g, ' ').trim() : '';
      // copies of one skill are listed once; a different skill with the same name is not hidden
      const key = `${name} ${description}`;
      if (!found.has(key)) found.set(key, { name, file, description });
    }
  }
  return [...found.values()];
}

function rank(items, terms, limit) {
  return items
    .map((item) => {
      const title = `${item.id || ''} ${item.name}`.toLowerCase();
      const body = `${item.category || ''} ${item.description}`.toLowerCase();
      // matching more of the words outranks matching one word in the title
      const points = (t) => (title.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0);
      return { item, score: terms.reduce((n, t) => n + (points(t) ? 10 + points(t) : 0), 0) };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => h.item);
}

function find(words) {
  const terms = words.join(' ').toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    console.log(SAY.need(`say what you need: ${CMD} find "pdf tables"`));
    return 1;
  }
  const local = rank(localSkills(), terms, 8);
  if (local.length) console.log('Already on this machine (read the file and use it):');
  for (const s of local) console.log(`${clean(s.name)}  ${s.file}\n    ${clean(s.description)}`);

  const { catalog } = loadManifest();
  const remote = rank(JSON.parse(readLibrary(catalog, 'skills_index.json') || '[]'), terms, 10);
  if (remote.length) console.log('\nIn the catalog (not downloaded yet):');
  for (const s of remote) console.log(`${clean(s.id)}  [risk: ${clean(s.risk)}]\n    ${clean(s.description)}`);
  if (remote.length) console.log(`\nAdd one with: ${CMD} add <id>`);

  const links = (readLibrary('awesome-agent-skills', 'README.md') || '')
    .split('\n')
    .filter((l) => l.startsWith('- **[') && terms.every((t) => l.toLowerCase().includes(t)))
    .slice(0, 5);
  if (links.length) console.log(`\nAlso listed by VoltAgent (read before installing):\n${links.map(clean).join('\n')}`);
  if (!local.length && !remote.length && !links.length) console.log('Nothing found. Try other words.');
  return 0;
}

// SkillSpector exit codes: 0 safe or caution, 1 high risk, anything else means the scan did not happen.
function scan(scanner, dir) {
  if (!scanner) return 'unscanned';
  const { status } = run(scanner, ['scan', dir, '--no-llm'], {
    stdio: 'ignore',
    timeout: 600000,
    env: { ...process.env, PYTHONUTF8: '1' },
  });
  return { 0: 'safe', 1: 'risky' }[status] || 'unscanned';
}

// A catalog skill comes from a stranger and was never part of Graut, so it is scanned first.
function add(id, opts) {
  const manifest = loadManifest();
  const source = manifest.sources.find((s) => s.id === manifest.catalog);
  const entry = JSON.parse(readLibrary(source.id, 'skills_index.json') || '[]').find((s) => s.id === id);
  if (!entry) throw new Error(`no catalog skill with id "${id}". Search with: ${CMD} find <words>`);
  // The catalog is third-party data, so its path is validated before it reaches git or the file system.
  if (!/^skills(\/[A-Za-z0-9_][A-Za-z0-9._-]*)+$/.test(entry.path)) throw new Error('unsafe path in catalog entry');
  const name = path.posix.basename(entry.path);
  if (name === 'graut' || coreNames(manifest).includes(name)) {
    throw new Error(`"${name}" is already inside Graut and is not replaced from the catalog`);
  }
  if (!ensureTool('git', false)) throw new Error(fixFor('git'));
  const scanner = ensureScanner(manifest);
  const stage = stageSkill(source, fetchSource(source, [entry.path]), name, entry.path);
  try {
    const verdict = scan(scanner, stage);
    if (verdict !== 'safe' && !opts['allow-risky']) {
      const why = verdict === 'risky' ? 'SkillSpector did not pass it' : 'it could not be scanned';
      console.log(SAY.need(`${why}. Read it, and only if you trust it run: ${CMD} add ${id} --allow-risky`));
      return 1;
    }
    const dest = path.join(ADDED, name);
    place(stage, dest, `${source.repo}@${source.sha}`);
    console.log(`Added. Graut uses it from: ${path.join(dest, 'SKILL.md')}\n\n${SAY.done}`);
    return 0;
  } finally {
    remove(stage);
  }
}

// `graut tools <skill>` shows what a skill needs here; with --install it adds what is missing.
function tools(names, opts) {
  const needs = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, 'needs.json'), 'utf8'));
  const manifest = loadManifest();
  const bundled = ['graut', ...coreNames(manifest)];
  if (!names.length) throw new Error(`say which skill: ${CMD} tools brag`);
  const unknown = names.filter((name) => !bundled.includes(name));
  if (unknown.length) throw new Error(`no skill called "${unknown.join(', ')}"`);
  const script = path.join(SKILL_DIR, 'scripts', 'graut.js').split(path.sep).join('/');
  let short = false;
  for (const name of names) {
    if (!needs[name]) {
      console.log(`${name} needs nothing extra.`);
      continue;
    }
    const dir = path.join(SKILLS, name);
    const check = () => needsOf(needs[name], dir);
    if (opts.install) {
      for (const item of check()) {
        if (item.ok || !item.add) continue;
        console.log(`Installing ${item.label} ...`);
        item.add();
      }
      if (needs[name].scanner) ensureScanner(manifest);
    }
    const items = check();
    if (needs[name].scanner) items.push({ label: 'SkillSpector scanner', ok: Boolean(findScanner()), fix: `${CMD} tools ${name} --install` });
    console.log(`${name}:`);
    for (const item of items) console.log(`  ${item.ok ? 'ok     ' : 'missing'} ${item.label}${item.ok ? '' : `: ${item.fix}`}`);
    if (items.every((item) => item.ok)) continue;
    short = true;
    if (opts.install) console.log('  A tool installed just now may only be found after the terminal or agent is reopened.');
    else console.log(`  To install what is missing: node "${script}" tools ${name} --install`);
  }
  if (!short) console.log(`\n${SAY.done}`);
  // looking is never a failure; an install that left something missing is
  return opts.install && short ? 1 : 0;
}

const HELP = `${SAY.help}

Run as: ${CMD} [command]

  install (default)    install Graut, its panel and what the skills need
  upgrade              get the newest version and install it
  doctor               show what is installed and what is missing
  find <words>         search skills on this machine and in the catalogs
  add <id>             scan one catalog skill and give it to Graut
  level [name]         show or set how hard Graut works: ${LEVELS.join(', ')}
  panel [on|off]       show or hide the Claude Code panel
  context <words>      relevant code and callers for a task (context off stops it)
  codegraph            add or repair CodeGraph, the code lookup
  tools <skill>        what a skill needs on this machine; --install adds it
  uninstall            remove everything Graut installed

Options
  --agents a,b         ${Object.keys(AGENTS).join(', ')} (default: every agent found)
  --no-codegraph       skip CodeGraph, the code lookup (about 60 MB download, 280 MB on disk)
  --full               also install every tool the skills can use
  --activate           add an always-on note to CLAUDE.md / AGENTS.md / GEMINI.md
  --no-plugin          Claude Code: copy the skill only, without the plugin and panel
  --no-system-deps     never install or ask about anything but the skills
  --allow-risky        with add: add it even if the scan fails or is missing`;

function main(argv) {
  if (argv[0] === 'context') return gather(argv.slice(1));
  const flag = { type: 'boolean' };
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      agents: { type: 'string' },
      'no-activate': flag, // accepted from older instructions: it is now the default
      activate: flag,
      full: flag,
      'with-codegraph': flag, // accepted from older instructions: it is now the default
      'no-codegraph': flag,
      install: flag, // with tools: add what is missing
      'no-plugin': flag,
      'no-system-deps': flag,
      'allow-risky': flag,
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command = 'install', ...rest] = positionals;
  if (values.help || command === 'help') {
    console.log(HELP);
    return 0;
  }
  if (command === 'install') return install(values);
  if (command === 'upgrade') return upgrade(values);
  if (command === 'uninstall') return uninstall(values);
  if (command === 'doctor') return doctor(values);
  if (command === 'hook') return hook();
  if (command === 'level') return level(rest[0], values);
  if (command === 'panel') return panel(rest[0]);
  if (command === 'codegraph') {
    if (!addCodeGraph()) return 1;
    console.log(`CodeGraph is ready.\n\n${SAY.done}`);
    return 0;
  }
  if (command === 'tools') return tools(rest, values);
  if (command === 'find') return find(rest);
  if (command === 'add' && rest[0]) return add(rest[0], values);
  console.log(HELP);
  return 1;
}

if (require.main === module) {
  (async () => {
    try {
      process.exitCode = await main(process.argv.slice(2));
    } catch (error) {
      console.error(SAY.need(error.message));
      process.exitCode = 1;
    }
  })();
} else {
  module.exports = { fetchSource, stageSkill, loadManifest };
}
