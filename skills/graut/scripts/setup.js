// Everything the bundled skills need beyond their own files, checked and installed in one place.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const codegraph = require('./context.js');

const WINDOWS = process.platform === 'win32';
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });
const works = (cmd, args, opts) => run(cmd, args, { stdio: 'ignore', ...opts }).status === 0;
// npm, npx and some installs of claude are .cmd files, which Windows only runs through cmd.
const shell = (cmd, args, opts) => (WINDOWS ? run('cmd.exe', ['/d', '/c', cmd, ...args], opts) : run(cmd, args, opts));
// Graut itself usually runs under npx, which passes its settings down in npm_* variables.
// A second npm or npx that inherits them looks for the wrong package, so they are removed.
const npm = (cmd, args, opts) => {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key)));
  return shell(cmd, args, { ...opts, env: clean });
};

// [command, version flag, winget id, brew name, apt/manual hint, skills that need it]
const TOOLS = {
  git: ['git', '--version', 'Git.Git', 'git', 'sudo apt install git', 'add, cloning'],
  uv: ['uv', '--version', 'astral-sh.uv', 'uv', 'install uv: https://docs.astral.sh/uv/', 'skill-inspector'],
  python: ['python', '--version', 'Python.Python.3.13', 'python', 'sudo apt install python3', 'design skills, gravitas, huashu-nuwa'],
  ffmpeg: ['ffmpeg', '-version', 'Gyan.FFmpeg.Essentials', 'ffmpeg', 'sudo apt install ffmpeg', 'brag, hyperframes and every video skill'],
};
// import name -> pip name
const MODULES = { numpy: 'numpy', scipy: 'scipy', PIL: 'pillow', 'google.genai': 'google-genai' };

function python() {
  return ['python3', 'python'].find((p) => works(p, ['-c', 'import sys; sys.exit(sys.version_info[0] != 3)'])) || null;
}

const hasTool = (name) => (name === 'python' ? Boolean(python()) : works(TOOLS[name][0], [TOOLS[name][1]]));

function fixFor(name) {
  const [, , wingetId, brewName, other] = TOOLS[name];
  if (WINDOWS) return `winget install --id ${wingetId} -e`;
  if (process.platform === 'darwin') return `brew install ${brewName}`;
  return other;
}

// Installs a missing tool through winget or brew, only with a person at the terminal to accept prompts.
function ensureTool(name, autoInstall) {
  if (hasTool(name)) return true;
  const manager = { win32: 'winget', darwin: 'brew' }[process.platform];
  if (autoInstall && manager && process.stdin.isTTY && works(manager, ['--version'])) {
    console.log(`\nInstalling ${name} ...`);
    run(manager, fixFor(name).split(' ').slice(1), { stdio: 'inherit' });
  }
  return hasTool(name);
}

// Several skills call `python3`. On Windows that name is usually a Microsoft Store placeholder,
// so a real python3.exe is placed beside python.exe. Returns the file it created, if any.
function addPython3() {
  if (!WINDOWS || works('python3', ['-c', ''])) return null;
  const exe = run('python', ['-c', 'import sys; print(sys.executable)']).stdout?.trim();
  if (!exe) return null;
  const copy = path.join(path.dirname(exe), 'python3.exe');
  if (fs.existsSync(copy)) return null;
  fs.copyFileSync(exe, copy);
  return copy;
}

function missingModules(py) {
  const code = `import importlib\nfor m in ${JSON.stringify(Object.keys(MODULES))}:\n    try: importlib.import_module(m)\n    except Exception: print(m)`;
  const r = run(py, ['-c', code]);
  return r.status === 0 ? r.stdout.split(/\r?\n/).filter(Boolean).map((m) => MODULES[m]) : Object.values(MODULES);
}

// Linux and Homebrew Pythons refuse pip installs unless told otherwise; that choice is left to the user.
function pipCommand(py, names) {
  const code = "import os, sysconfig; print(os.path.exists(os.path.join(sysconfig.get_path('stdlib'), 'EXTERNALLY-MANAGED')))";
  const managed = run(py, ['-c', code]).stdout?.trim() === 'True';
  return `${py} -m pip install --user ${managed ? '--break-system-packages ' : ''}${names.join(' ')}`;
}

function installModules(py, names) {
  const pip = (extra, stdio) =>
    run(py, ['-m', 'pip', 'install', '--quiet', ...extra, ...names], { stdio }).status === 0;
  // --user is refused inside a virtual environment, so fall back to a plain install there
  return pip(['--user'], 'ignore') || pip([], 'inherit');
}

// Of Graut's own skill folders, those that carry Node packages and do not have them yet.
const nodeFolders = (skillDirs) =>
  skillDirs
    .map((dir) => path.join(dir, 'scripts'))
    .filter((dir) => fs.existsSync(path.join(dir, 'package.json')) && !fs.existsSync(path.join(dir, 'node_modules')));

// The design engine is one program, downloaded once into ~/.impeccable and checked against a pinned hash.
function engine(skillDir, args, opts) {
  const launcher = path.join(skillDir, 'scripts', WINDOWS ? 'impeccable.cmd' : 'impeccable');
  if (!fs.existsSync(launcher)) return null;
  return WINDOWS
    ? run('cmd.exe', ['/d', '/s', '/c', `""${launcher}" ${args}"`], { windowsVerbatimArguments: true, ...opts })
    : run('sh', [launcher, ...args.split(' ')], opts);
}

// Adds CodeGraph to Graut's own folder. Keeps a copy the user installed, and updates Graut's older one.
// Returns whether code lookup works now; the skills work either way.
function installCodeGraph() {
  const own = codegraph.localVersion();
  if (own === codegraph.VERSION || (!own && codegraph.installedByUser())) return codegraph.installed();
  const dir = codegraph.localDir();
  console.log(`\nAdding CodeGraph for code lookup (about 60 MB to download, 280 MB on disk, in ${dir}) ...`);
  fs.mkdirSync(dir, { recursive: true });
  const args = ['install', '--prefix', dir, '--no-audit', '--no-fund', '--loglevel=error', '--ignore-scripts', '--include=optional', codegraph.PACKAGE];
  const done = npm('npm', args, { cwd: os.tmpdir(), stdio: 'inherit', timeout: 900000 }).status === 0;
  const ok = done && codegraph.installed();
  // half a download would be taken for a working copy
  if (!ok) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  return ok;
}

// Installs what is missing for these skill folders (--full). Returns what the user still has to do.
function prepare(skillDirs, remember) {
  const todo = [];
  const step = (label, ok, fix) => {
    console.log(`  ${ok ? 'ok     ' : 'MISSING'} ${label}`);
    if (!ok && fix) todo.push(fix);
  };
  console.log('\nSetting up what the skills need. The first time takes a few minutes.');

  const py = python();
  if (py) {
    const created = addPython3();
    if (created) remember(created);
    if (WINDOWS) step('python3 command', works('python3', ['-c', '']), 'use `python` wherever a skill says `python3`');
    let missing = missingModules(py);
    if (missing.length) installModules(py, missing);
    missing = missingModules(py);
    step('Python packages', !missing.length, missing.length && pipCommand(py, missing));
  }

  for (const folder of nodeFolders(skillDirs)) {
    console.log(`  installing packages for ${path.basename(path.dirname(folder))} ...`);
    // `ci` installs exactly the lock file, where the skill ships one
    const verb = fs.existsSync(path.join(folder, 'package-lock.json')) ? 'ci' : 'install';
    const ok = npm('npm', [verb, '--no-audit', '--no-fund', '--loglevel=error'], { cwd: folder, stdio: 'inherit' }).status === 0;
    step(`packages for ${path.basename(path.dirname(folder))}`, ok, `run npm ${verb} in ${folder}`);
  }

  const impeccable = skillDirs.find((dir) => path.basename(dir) === 'impeccable');
  if (impeccable) {
    console.log('  fetching the design engine ...');
    step('design engine (impeccable)', engine(impeccable, '--version', { timeout: 300000 })?.status === 0, 'check your connection, then run install again');
  }

  console.log('  fetching the video tool ...');
  const video = npm('npx', ['--yes', 'hyperframes@latest', '--version'], { timeout: 300000 }).status === 0;
  step('video tool (hyperframes)', video, 'check your connection, then run: npx --yes hyperframes@latest --version');
  return todo;
}

// Python packages by the name pip knows and the name a script imports.
const IMPORTS = { numpy: 'numpy', scipy: 'scipy', pillow: 'PIL', 'google-genai': 'google.genai', fonttools: 'fontTools' };
const unimportable = (py, packages) =>
  packages.filter((name) => run(py, ['-c', `import ${IMPORTS[name]}`]).status !== 0);

// Linux package names, and the package managers tried in turn with their install words.
const LINUX_NAMES = { git: 'git', python: 'python3', ffmpeg: 'ffmpeg' };
const LINUX_MANAGERS = [['apt-get', ['install', '-y']], ['dnf', ['install', '-y']], ['pacman', ['-S', '--noconfirm']], ['zypper', ['--non-interactive', 'install']]];

// Installs one tool with this system's package manager, without questions: the caller already has
// the user's yes. Never asks for a password. Returns false where it cannot.
function installTool(name) {
  const shown = { stdio: 'inherit', timeout: 900000 };
  const [, , wingetId, brewName] = TOOLS[name];
  if (WINDOWS) {
    const args = ['install', '--id', wingetId, '-e', '--silent', '--accept-source-agreements', '--accept-package-agreements'];
    return shell('winget', args, shown).status === 0;
  }
  if (process.platform === 'darwin') return works('brew', ['--version']) && run('brew', ['install', brewName], shown).status === 0;
  if (name === 'uv') {
    const py = python();
    return Boolean(py) && run(py, ['-m', 'pip', 'install', '--user', '--quiet', 'uv'], shown).status === 0;
  }
  const found = LINUX_MANAGERS.find(([manager]) => works(manager, ['--version']));
  if (!found) return false;
  const [manager, words] = found;
  const root = process.getuid?.() === 0;
  if (!root && !works('sudo', ['-n', 'true'])) return false; // a password would be needed
  const as = (args) => (root ? run(manager, args, shown) : run('sudo', ['-n', manager, ...args], shown));
  if (manager === 'apt-get') as(['update', '-qq']); // a new machine has no package lists yet
  return as([...words, LINUX_NAMES[name]]).status === 0;
}

// What one skill needs on this machine. Each item says whether it is there, the command that adds
// it, and, where Graut can do that itself, how.
function needsOf(need, skillDir) {
  const items = [];
  if (need.node22) {
    const ok = Number(process.versions.node.split('.')[0]) >= 22;
    items.push({ label: 'Node.js 22 or newer', ok, fix: 'upgrade Node.js from https://nodejs.org' });
  }
  for (const name of need.tools || []) items.push({ label: name, ok: hasTool(name), fix: fixFor(name), add: () => installTool(name) });
  const py = python();
  if (need.pip) {
    const missing = py ? unimportable(py, need.pip) : need.pip;
    items.push({
      label: `Python packages ${need.pip.join(', ')}`,
      ok: !missing.length,
      fix: py ? pipCommand(py, missing) : `after Python: pip install ${need.pip.join(' ')}`,
      add: () => {
        const now = python();
        if (now) installModules(now, unimportable(now, need.pip));
      },
    });
  }
  if (need.npm) {
    const bare = nodeFolders([skillDir]);
    items.push({
      label: 'the skill\'s own Node packages',
      ok: !bare.length,
      fix: `run npm ci in ${path.join(skillDir, 'scripts')}`,
      add: () => {
        for (const folder of bare) {
          const verb = fs.existsSync(path.join(folder, 'package-lock.json')) ? 'ci' : 'install';
          npm('npm', [verb, '--no-audit', '--no-fund', '--loglevel=error'], { cwd: folder, stdio: 'inherit' });
        }
      },
    });
  }
  return items;
}

// What `doctor` reports: each tool, which skills use it and how to add it. All of them are optional.
function report(skillDirs) {
  const line = (ok, label, users, fix) => {
    console.log(`${ok ? 'ok      ' : 'optional'} ${label}  (${users})${ok || !fix ? '' : `: ${fix}`}`);
  };
  for (const [name, spec] of Object.entries(TOOLS)) line(hasTool(name), name, spec[5], fixFor(name));
  const py = python();
  if (py) {
    if (WINDOWS) line(works('python3', ['-c', '']), 'python3 command', 'skills that call python3', 'or use `python`');
    const missing = missingModules(py);
    line(!missing.length, 'Python packages', 'design, day-in-my-life', missing.length && pipCommand(py, missing));
  }
  line(codegraph.installed(), 'CodeGraph', 'code context for every /graut call', codegraph.INSTALL);
  const bare = nodeFolders(skillDirs);
  line(!bare.length, 'skill packages', 'day-in-my-life, session-story, p5-paint-animation', 'run install --full');
  line(Number(process.versions.node.split('.')[0]) >= 22, 'Node.js 22 or newer', 'video skills', 'upgrade Node.js');
  console.log('note    GEMINI_API_KEY is needed only for image generation in `design`' + (process.env.GEMINI_API_KEY ? ' (set)' : ' (not set)'));
}

module.exports = { run, works, shell, npm, TOOLS, hasTool, fixFor, ensureTool, addPython3, prepare, report, installCodeGraph, needsOf };
