'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const GRAUT = path.join(ROOT, 'skills', 'graut');
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

// Offline sandbox: a copy of the graut skill holding two fake packs,
// and a local git repo standing in for the catalog.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'graut-test-'));
const home = path.join(tmp, 'home');
const pkg = path.join(tmp, 'pkg'); // laid out like the published package
const bundle = path.join(pkg, 'skills', 'graut');
const upstream = path.join(tmp, 'upstream');
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const skill = (name, description) => `---\nname: ${name}\ndescription: ${description}\n---\nbody\n`;

fs.cpSync(path.join(GRAUT, 'scripts'), path.join(bundle, 'scripts'), { recursive: true });
write(path.join(bundle, 'SKILL.md'), skill('graut', 'master'));
fs.copyFileSync(path.join(GRAUT, 'levels.json'), path.join(bundle, 'levels.json'));
write(path.join(bundle, 'needs.json'), JSON.stringify({ alpha: { tools: ['ffmpeg'] } }));
// two specialists beside graut, each with the license file every bundled skill carries
const sibling = (...p) => path.join(pkg, 'skills', ...p);
for (const [name, description] of [['alpha', 'makes walrus things'], ['beta', 'bundled']]) {
  write(sibling(name, 'SKILL.md'), skill(name, description));
  write(sibling(name, 'UPSTREAM-LICENSE'), 'MIT');
}
// as it arrives from a package published on Windows: not marked runnable
write(sibling('alpha', 'scripts', 'run'), '#!/bin/sh\necho ran\n');
const index = JSON.stringify([
  { id: 'extra', name: 'extra', path: 'skills/extra', description: 'pdf tables', risk: 'safe' },
  { id: 'evil', name: 'evil', path: 'skills/../../escape', description: 'x', risk: 'safe' },
]);
write(path.join(bundle, 'library', 'cat', 'skills_index.json'), index);

write(path.join(upstream, 'skills', 'extra', 'SKILL.md'), skill('extra', 'pdf tables'));
write(path.join(upstream, 'LICENSE'), 'MIT');
const git = (...args) => execFileSync('git', ['-C', upstream, ...args], { encoding: 'utf8' }).trim();
git('init', '-q');
git('add', '.');
git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-qm', 'seed');

const manifest = path.join(tmp, 'sources.json');
write(
  manifest,
  JSON.stringify({
    catalog: 'cat',
    sources: [
      { id: 'one', repo: upstream, sha: 'unused', skills: { alpha: 'skills/alpha', beta: 'skills/beta' } },
      { id: 'cat', repo: upstream, sha: git('rev-parse', 'HEAD'), library: [] },
    ],
  })
);

// A scanner installed on this machine must not change the results, so the sandbox cannot see one.
const hasScanner = (dir) => ['skillspector', 'skillspector.exe'].some((f) => fs.existsSync(path.join(dir, f)));
const sandbox = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'PATH'));
Object.assign(sandbox, {
  PATH: (process.env.PATH || '').split(path.delimiter).filter((d) => d && !hasScanner(d)).join(path.delimiter),
  UV_TOOL_BIN_DIR: path.join(tmp, 'no-tools'),
  GRAUT_HOME: home,
  GRAUT_SOURCES: manifest,
});

const graut = (...args) =>
  spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), ...args], {
    cwd: tmp,
    encoding: 'utf8',
    env: sandbox,
  });
const claude = path.join(home, '.claude', 'skills');
const codex = path.join(home, '.agents', 'skills');
const memory = path.join(home, '.claude', 'CLAUDE.md');
const flags = ['--agents', 'claude,codex', '--no-system-deps', '--no-plugin'];

// left by an earlier Graut install
write(path.join(claude, 'alpha', 'SKILL.md'), skill('alpha', 'old copy'));
write(path.join(claude, 'alpha', '.graut'), 'Pranjal240/Graut\n');
// the user's own skills
write(path.join(claude, 'beta', 'SKILL.md'), skill('beta', 'user zebra version'));
write(path.join(codex, 'graut', 'SKILL.md'), skill('graut', 'user graut'));
write(memory, 'my own rules\n');
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('hook tells Claude about Graut quietly until CLAUDE.md does', () => {
  const said = graut('hook').stdout;
  assert.match(said, /Call the `graut` skill before doing the work yourself[^]*never needs it/);
  assert.doesNotMatch(said, /Tention|every task/);
});

// the same specialist copied by another tool: no marker, but Graut's license file
write(path.join(codex, 'alpha', 'SKILL.md'), skill('alpha', 'copied by the skills installer'));
write(path.join(codex, 'alpha', 'UPSTREAM-LICENSE'), 'MIT');

test('install puts every skill side by side, updates Graut copies and keeps user folders', () => {
  for (let run = 0; run < 2; run++) {
    const r = graut('install', ...flags);
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /Tention mat le, teri problem me graut bhar denge/);
    assert.match(r.stdout, /claude: 2 skills installed in [^\n]*\n[^\n]*claude: kept your own folders, not replaced: beta|claude: 2 skills installed in [\s\S]*claude: kept your own folders, not replaced: beta/);
    assert.match(r.stdout, /codex: kept your own folders, not replaced: graut/);
  }
  for (const folder of [claude, codex]) {
    assert.deepStrictEqual(fs.readdirSync(folder).sort(), ['alpha', 'beta', 'graut']);
    assert.match(read(folder, 'alpha', 'SKILL.md'), /walrus/);
  }
  if (process.platform !== 'win32') {
    assert.strictEqual(execFileSync(path.join(claude, 'alpha', 'scripts', 'run'), { encoding: 'utf8' }), 'ran\n');
  }
  assert.match(read(claude, 'beta', 'SKILL.md'), /zebra/);
  assert.match(read(codex, 'graut', 'SKILL.md'), /user graut/);
  // instruction files are the user's own
  assert.strictEqual(read(memory), 'my own rules\n');
  assert.ok(!fs.existsSync(`${memory}.graut.bak`));
});

test('a note goes into instruction files only on request, and comes out again', () => {
  assert.strictEqual(graut('install', ...flags, '--activate').status, 0);
  assert.strictEqual(read(memory).match(/graut:start/g).length, 1);
  assert.strictEqual(read(`${memory}.graut.bak`), 'my own rules\n');
  assert.doesNotMatch(graut('hook').stdout, /Graut level/);
  assert.strictEqual(graut('install', ...flags).status, 0);
  assert.strictEqual(read(memory), 'my own rules\n');
});

test('level edits an instruction file only when it holds the note or the user asks', () => {
  const set = (...args) => graut('level', ...args, '--agents', 'claude');
  assert.match(graut('level').stdout, /Graut level: full/);
  assert.strictEqual(set('ultra').status, 0);
  assert.strictEqual(read(memory), 'my own rules\n');
  set('ultra', '--activate');
  assert.match(read(memory), /Graut level: ultra/);
  set('lite');
  assert.match(read(memory), /Graut level: lite/);
  set('off');
  assert.strictEqual(read(memory), 'my own rules\n');
  set('full');
  assert.strictEqual(read(memory), 'my own rules\n');
  assert.match(set('turbo').stderr, /unknown level/);
});

// A stand-in for npm that puts a stand-in CodeGraph where it is told to, or fails.
test('CodeGraph comes by default into Graut\'s own folder, and a failure stops nothing', () => {
  const bin = path.join(tmp, 'asknpm');
  const log = path.join(tmp, 'ask.log');
  const shim = path.join(bin, 'shim.js'); // what the stand-in npm installs as CodeGraph
  write(
    shim,
    "const fs = require('fs'); const [what] = process.argv.slice(2);\n" +
      "if (what === 'init') { fs.mkdirSync('.codegraph', { recursive: true }); fs.writeFileSync('.codegraph/codegraph.db', ''); }\n" +
      "if (what === 'explore') console.log('Exploration: own copy');\n"
  );
  write(
    path.join(bin, 'npm.js'),
    "const fs = require('fs'), path = require('path'); const a = process.argv.slice(2);\n" +
      'fs.appendFileSync(' + JSON.stringify(log) + ", a.join(' ') + String.fromCharCode(10));\n" +
      'if (process.env.FAIL_NPM) process.exit(1);\n' +
      "const dir = path.join(a[a.indexOf('--prefix') + 1], 'node_modules', '@colbymchenry', 'codegraph');\n" +
      'fs.mkdirSync(dir, { recursive: true });\n' +
      "fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ version: a[a.length - 1].split('@').pop() }));\n" +
      'fs.copyFileSync(' + JSON.stringify(shim) + ", path.join(dir, 'npm-shim.js'));\n"
  );
  write(path.join(bin, 'npm.cmd'), '@"' + process.execPath + '" "%~dp0npm.js" %*\r\n');
  write(path.join(bin, 'npm'), '#!/bin/sh\nexec "' + process.execPath + '" "$(dirname "$0")/npm.js" "$@"\n');
  fs.chmodSync(path.join(bin, 'npm'), 0o755);
  const key = Object.keys(sandbox).find((k) => k.toUpperCase() === 'PATH');
  // a CodeGraph already on this machine must not hide what is being tested
  const clean = sandbox[key].split(path.delimiter).filter((d) => !['codegraph', 'codegraph.cmd'].some((f) => fs.existsSync(path.join(d, f))));
  const elsewhere = path.join(tmp, 'home with space');
  const run = (args, extra = {}, cwd = tmp) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...sandbox, ...extra, GRAUT_HOME: elsewhere, [key]: [bin, ...clean].join(path.delimiter) },
    });
  const asked = () => (fs.existsSync(log) ? read(log).trim().split('\n') : []);
  const install = ['install', '--agents', 'codex'];

  assert.strictEqual(run([...install, '--no-codegraph']).status, 0);
  assert.deepStrictEqual(asked(), []);

  const broken = run(install, { FAIL_NPM: '1' });
  assert.strictEqual(broken.status, 0, broken.stdout + broken.stderr);
  assert.match(broken.stdout, /could not be added just now\. Every skill still works[\s\S]*le bhai isme graut bhardiya/);
  assert.ok(!fs.existsSync(path.join(elsewhere, '.graut', 'codegraph')), 'half a download is removed');

  fs.rmSync(log);
  const good = run(install);
  assert.strictEqual(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /Code context is on/);
  assert.strictEqual(asked().length, 1);
  assert.match(asked()[0], /^install --prefix .*home with space.*codegraph .*--ignore-scripts .*@colbymchenry\/codegraph@/);
  assert.doesNotMatch(asked()[0], / -g /);
  assert.strictEqual(run(install).status, 0);
  assert.strictEqual(asked().length, 1, 'a working copy is not downloaded again');

  const project = path.join(tmp, 'own-project');
  write(path.join(project, 'a.js'), 'export function a() {}');
  assert.match(run(['context', 'a'], {}, project).stdout, /Exploration: own copy/);
  assert.strictEqual(run(['uninstall']).status, 0);
  assert.ok(!fs.existsSync(path.join(elsewhere, '.graut')));
});

// Stand-ins for every package manager, which only note that they were asked.
test('a skill\'s tools are checked, and installed only on request, with this system\'s package manager', () => {
  const bin = path.join(tmp, 'managers');
  const log = path.join(tmp, 'managers.log');
  const note = "require('fs').appendFileSync(" + JSON.stringify(log) + ", process.argv.slice(2).join(' ') + String.fromCharCode(10));";
  write(path.join(bin, 'note.js'), note);
  for (const name of ['winget', 'brew', 'apt-get']) {
    write(path.join(bin, name + '.cmd'), '@"' + process.execPath + '" "%~dp0note.js" ' + name + ' %*\r\n');
    write(path.join(bin, name), '#!/bin/sh\nexec "' + process.execPath + '" "' + path.join(bin, 'note.js') + '" ' + name + ' "$@"\n');
    fs.chmodSync(path.join(bin, name), 0o755);
  }
  // sudo without a password: drop its option and run the command
  write(path.join(bin, 'sudo'), '#!/bin/sh\n[ "$1" = "-n" ] && shift\n# the folders holding "true" may be hidden from this test\n[ "$1" = "true" ] && exit 0\nexec "$@"\n');
  fs.chmodSync(path.join(bin, 'sudo'), 0o755);
  const key = Object.keys(sandbox).find((k) => k.toUpperCase() === 'PATH');
  const clean = sandbox[key].split(path.delimiter).filter((d) => !['ffmpeg', 'ffmpeg.exe'].some((f) => fs.existsSync(path.join(d, f))));
  const run = (...args) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'tools', ...args], {
      cwd: tmp,
      encoding: 'utf8',
      env: { ...sandbox, [key]: [bin, ...clean].join(path.delimiter) },
    });
  const asked = () => (fs.existsSync(log) ? read(log) : '');
  const hasFfmpeg = clean.some((d) => ['ffmpeg', 'ffmpeg.exe'].some((f) => fs.existsSync(path.join(d, f))));
  assert.ok(!hasFfmpeg);

  const look = run('alpha');
  assert.strictEqual(look.status, 0, look.stdout + look.stderr);
  assert.match(look.stdout, /alpha:\s+missing ffmpeg: .*(winget|brew|apt)[\s\S]*To install what is missing: node ".*graut\.js" tools alpha --install/);
  assert.strictEqual(asked(), '', 'looking installs nothing');

  const added = run('alpha', '--install');
  assert.match(added.stdout, /Installing ffmpeg/);
  const expected = {
    win32: /^winget install --id Gyan\.FFmpeg\.Essentials -e --silent/m,
    darwin: /^brew install ffmpeg$/m,
    linux: /^apt-get install -y ffmpeg$/m,
  }[process.platform];
  assert.match(asked(), expected);
  // the stand-in installed nothing, so the check says so
  assert.strictEqual(added.status, 1, added.stdout);

  assert.match(run('beta').stdout, /beta needs nothing extra/);
  assert.match(run('clippy').stderr, /no skill called "clippy"/);
  assert.match(run().stderr, /say which skill/);
});

test('with the plugin on, the note leaves CLAUDE.md and the hook maps the project once', () => {
  const settings = path.join(home, '.claude', 'settings.json');
  const project = path.join(tmp, 'mapped');
  write(path.join(project, 'lib', 'money.js'), 'export function formatRupees() {}');
  const hook = () =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'hook'], { cwd: project, encoding: 'utf8', env: sandbox }).stdout;

  write(settings, JSON.stringify({ enabledPlugins: { 'graut@graut': true } }));
  assert.strictEqual(graut('level', 'full', '--agents', 'claude').status, 0);
  assert.strictEqual(read(memory).trim(), 'my own rules');
  assert.match(hook(), /Graut level: full[^]*Codebase map[^]*lib.: formatRupees/);

  // ponytail already prints the map
  write(settings, JSON.stringify({ enabledPlugins: { 'graut@graut': true, 'ponytail@ponytail': true } }));
  assert.doesNotMatch(hook(), /Codebase map/);
  fs.rmSync(settings);
  graut('level', 'off', '--agents', 'claude');
  assert.match(hook(), /switched off: do not use the graut skill/);
  assert.doesNotMatch(hook(), /Codebase map/);
  graut('level', 'full', '--agents', 'claude');
});

test('the panel can be hidden and shown from the command line', () => {
  const file = path.join(home, '.graut', 'panel');
  assert.match(graut('panel').stdout, /Graut panel: on/);
  assert.strictEqual(graut('panel', 'off').status, 0);
  assert.strictEqual(read(file).trim(), 'off');
  assert.match(graut('panel').stdout, /Graut panel: off/);
  assert.match(graut('panel', 'maybe').stderr, /unknown panel setting/);
  graut('panel', 'on');
  assert.strictEqual(read(file).trim(), 'on');
});

// A stand-in for CodeGraph that notes how it was called.
test('context indexes a project once, then reuses it, with reporting off and only plain words', () => {
  const bin = path.join(tmp, 'fakecg');
  const log = path.join(tmp, 'cg.log');
  write(
    path.join(bin, 'codegraph.js'),
    "const fs = require('fs'); const args = process.argv.slice(2);\n" +
      'fs.appendFileSync(' + JSON.stringify(log) + ', JSON.stringify({ args, quiet: [process.env.DO_NOT_TRACK, process.env.CODEGRAPH_TELEMETRY] }) + String.fromCharCode(10));\n' +
      "if (args[0] === 'init') { fs.mkdirSync('.codegraph', { recursive: true }); fs.writeFileSync('.codegraph/codegraph.db', ''); }\n" +
      "if (args[0] === 'explore') console.log('Exploration: found it');\n"
  );
  write(path.join(bin, 'codegraph.cmd'), '@"' + process.execPath + '" "%~dp0codegraph.js" %*\r\n');
  write(path.join(bin, 'codegraph'), '#!/bin/sh\nexec "' + process.execPath + '" "$(dirname "$0")/codegraph.js" "$@"\n');
  fs.chmodSync(path.join(bin, 'codegraph'), 0o755);

  const project = path.join(tmp, 'ctxproj');
  write(path.join(project, 'src', 'pay.js'), 'export function pay() {}');
  // a project must not be able to supply the program that gets run
  write(path.join(project, 'codegraph.cmd'), '@echo x> planted.txt\r\n');
  const key = Object.keys(sandbox).find((k) => k.toUpperCase() === 'PATH');
  const ask = (cwd, found, ...words) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'context', ...words], {
      cwd,
      encoding: 'utf8',
      env: { ...sandbox, [key]: found ? bin + path.delimiter + sandbox[key] : path.join(tmp, 'empty') },
    }).stdout;
  const calls = () => read(log).trim().split('\n').map((line) => JSON.parse(line));

  assert.match(ask(project, false, 'pay'), /No code context: CodeGraph is not installed.*npx graut-bhar-de codegraph/);
  assert.match(ask(project, true, 'pay; echo hacked > x.txt & --force'), /Indexing this project once[\s\S]*Exploration: found it/);
  assert.match(ask(path.join(project, 'src'), true, 'pay'), /^Exploration: found it/);
  const made = calls().filter((c) => c.args[0] !== '--version');
  assert.deepStrictEqual(made.map((c) => c.args[0]), ['init', 'explore', 'sync', 'explore']);
  assert.deepStrictEqual(made[0].args, ['init', '--local-only', '--yes']);
  assert.deepStrictEqual(made[1].args, ['explore', '--max-files', '3', '--', 'pay', 'echo', 'hacked', 'x.txt']);
  assert.ok(calls().every((c) => c.quiet.join() === '1,0'));
  assert.ok(!fs.existsSync(path.join(project, 'planted.txt')) && !fs.existsSync(path.join(project, 'x.txt')));

  // a session in an indexed project is told to ask the index first
  const hook = (cwd) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'hook'], { cwd, encoding: 'utf8', env: sandbox }).stdout;
  assert.match(hook(path.join(project, 'src')), /This project has a code index[^]*graut\.js" context/);
  graut('context', 'off');
  assert.doesNotMatch(hook(project), /code index/);
  graut('context', 'on');
  assert.doesNotMatch(hook(path.dirname(project)), /code index/);

  // nothing to gather from
  const notes = path.join(tmp, 'notes');
  write(path.join(notes, 'a.txt'), 'hi');
  assert.match(ask(notes, true, 'pay'), /there is no source code here/);
  assert.match(ask(home, true, 'pay'), /home folder/);
  // reached through a link, as macOS does with its temporary folders, it is still the home folder
  const linked = path.join(tmp, 'home-link');
  fs.symlinkSync(home, linked, 'junction');
  assert.match(ask(linked, true, 'pay'), /home folder/);
  fs.rmSync(linked, { recursive: true, force: true });
  assert.match(ask(project, true), /name the symbols/);

  graut('context', 'off');
  assert.match(ask(project, true, 'pay'), /switched it off/);
  graut('context', 'on');
  assert.match(ask(project, true, 'pay'), /Exploration: found it/);
});

test('an installed skill names its own folder, so no model has to work it out', () => {
  const skillFile = path.join(bundle, 'SKILL.md');
  const before = read(skillFile);
  const elsewhere = path.join(tmp, 'pinned-home');
  write(skillFile, before + 'Run node "<GRAUT>/scripts/graut.js".\n\x60<GRAUT>\x60 is the folder of this one. Use its full path.\n');
  const r = spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'install', ...flags], {
    cwd: tmp,
    encoding: 'utf8',
    env: { ...sandbox, GRAUT_HOME: elsewhere },
  });
  write(skillFile, before);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const folder = path.join(elsewhere, '.agents', 'skills', 'graut').split(path.sep).join('/');
  const installed = read(folder, 'SKILL.md');
  assert.ok(installed.includes('node "' + folder + '/scripts/graut.js"'), installed);
  assert.ok(installed.includes('The Graut folder is \x60' + folder + '\x60.'), installed);
  assert.doesNotMatch(installed, /<GRAUT>/);
});

test('uninstall removes a plugin added from GitHub, its old copies, and says what stays', () => {
  const elsewhere = path.join(tmp, 'gone-home');
  const cache = path.join(elsewhere, '.claude', 'plugins', 'cache', 'graut', 'graut', '1.0.0');
  write(path.join(cache, 'x'), 'old');
  // switched off, and never copied to ~/.graut: still Graut's to remove
  write(path.join(elsewhere, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'graut@graut': false } }));
  write(path.join(elsewhere, '.claude', 'CLAUDE.md'), 'mine\n');
  const run = (...args) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), ...args], { cwd: tmp, encoding: 'utf8', env: { ...sandbox, GRAUT_HOME: elsewhere } });
  // a switched-off plugin does not get a note that points at it
  assert.strictEqual(run('level', 'ultra', '--agents', 'claude').status, 0);
  assert.strictEqual(read(elsewhere, '.claude', 'CLAUDE.md').trim(), 'mine');
  const r = run('uninstall');
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Removed the Claude Code plugin[^]*Close and reopen your agent/);
  assert.ok(!fs.existsSync(path.join(elsewhere, '.claude', 'plugins', 'cache', 'graut')));
});

test('doctor does not fail over an agent Graut was never installed for', () => {
  const elsewhere = path.join(tmp, 'doctor-home');
  fs.mkdirSync(path.join(elsewhere, '.cursor'), { recursive: true });
  fs.mkdirSync(path.join(elsewhere, '.codex'), { recursive: true });
  const run = (...args) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), ...args], { cwd: tmp, encoding: 'utf8', env: { ...sandbox, GRAUT_HOME: elsewhere } });
  assert.strictEqual(run('install', '--agents', 'codex', '--no-system-deps').status, 0);
  const out = run('doctor').stdout;
  assert.match(out, /codex: 3\/3 skills/);
  assert.match(out, /not installed for cursor \(add with: npx graut-bhar-de --agents cursor\)/);
  assert.doesNotMatch(out, /cursor: 0/);
  assert.strictEqual(run('doctor').status, 0, 'missing optional tools never fail the check');
  // asked for by name, a missing install is still reported
  assert.match(run('doctor', '--agents', 'cursor').stdout, /cursor: 0\/3 skills/);
});

test('words after context are the question, even ones that look like options', () => {
  const empty = path.join(tmp, 'no-code');
  fs.mkdirSync(empty, { recursive: true });
  const r = spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'context', '--no-such-option', 'pay'], { cwd: empty, encoding: 'utf8', env: sandbox });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.match(r.stdout, /No code context/);
});

test('find searches Graut skills, other local skills and the catalog', () => {
  assert.match(graut('find', 'walrus').stdout, /Already on this machine[\s\S]*alpha[\s\S]*SKILL\.md/);
  assert.match(graut('find', 'zebra').stdout, /beta/);
  assert.match(graut('find', 'pdf').stdout, /In the catalog[\s\S]*extra/);
});

test('add gives a catalog skill to Graut only past the scan or on request', () => {
  const added = path.join(home, '.graut', 'packs', 'extra');
  // with no scanner, a catalog skill is not added silently
  const first = graut('add', 'extra');
  assert.notStrictEqual(first.status, 0, first.stdout);
  assert.match(first.stdout, /par isse kam nhi chalega/);
  assert.ok(!fs.existsSync(added));
  const forced = graut('add', 'extra', '--allow-risky');
  assert.strictEqual(forced.status, 0, forced.stdout + forced.stderr);
  assert.ok(fs.existsSync(path.join(added, 'UPSTREAM-LICENSE')));
  assert.ok(!fs.existsSync(path.join(claude, 'extra')));
});

test('add refuses unknown ids and paths that escape', () => {
  assert.notStrictEqual(graut('add', 'nope').status, 0);
  const r = graut('add', 'evil', '--allow-risky');
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stderr, /unsafe path/);
});

test('unknown agent is rejected', () => {
  assert.match(graut('install', '--agents', 'clippy').stderr, /unknown agent/);
});

test('uninstall removes only what Graut added', () => {
  assert.strictEqual(graut('uninstall').status, 0);
  assert.deepStrictEqual(fs.readdirSync(claude), ['beta']);
  assert.deepStrictEqual(fs.readdirSync(codex), ['graut']);
  assert.strictEqual(read(memory), 'my own rules\n');
});

test('with Claude Code present, install adds the plugin instead of a second skill copy', () => {
  const home2 = path.join(tmp, 'home2');
  const bin = path.join(tmp, 'fakebin');
  const log = path.join(tmp, 'claude.log');
  // a stand-in for the claude command that records what it was asked to do
  write(
    path.join(bin, 'claude.js'),
    `require('fs').appendFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)) + '\\n');
if (process.argv.slice(2).join(' ') === 'plugin list') console.log('graut@graut\\nponytail@ponytail');`
  );
  write(path.join(bin, 'claude.cmd'), '@node "%~dp0claude.js" %*\r\n');
  write(path.join(bin, 'claude'), '#!/bin/sh\nexec node "$(dirname "$0")/claude.js" "$@"\n');
  fs.chmodSync(path.join(bin, 'claude'), 0o755);
  write(path.join(pkg, '.claude-plugin', 'plugin.json'), '{}');
  write(path.join(home2, '.claude', 'skills', 'alpha', '.graut'), 'Pranjal240/Graut\n');
  write(path.join(home2, '.claude', 'skills', 'graut', '.graut'), 'Pranjal240/Graut\n');
  // the tip about ponytail is for a plugin that is switched on, not merely listed
  write(path.join(home2, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'ponytail@ponytail': true } }));
  const withClaude = (...args) =>
    spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), ...args], {
      cwd: tmp,
      encoding: 'utf8',
      env: { ...sandbox, GRAUT_HOME: home2, PATH: `${bin}${path.delimiter}${sandbox.PATH}` },
    });

  const r = withClaude('install', '--agents', 'claude', '--no-system-deps');
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Graut plugin installed with the panel and 3 skills/);
  assert.match(r.stdout, /claude plugin disable ponytail@ponytail/);
  const copy = path.join(home2, '.graut', 'plugin');
  for (const file of ['.claude-plugin/plugin.json', 'skills/graut/SKILL.md', 'skills/alpha/SKILL.md', 'skills/beta/SKILL.md']) {
    assert.ok(fs.existsSync(path.join(copy, file)), file);
  }
  // separate copies would list the plugin's skills twice
  for (const name of ['graut', 'alpha']) assert.ok(!fs.existsSync(path.join(home2, '.claude', 'skills', name)), name);
  const asked = () => read(log).trim().split('\n').map((line) => JSON.parse(line).join(' '));
  assert.ok(asked().includes(`plugin marketplace add ${copy}`), asked().join(' | '));
  assert.ok(asked().includes('plugin install graut@graut'));

  assert.strictEqual(withClaude('uninstall', '--agents', 'claude').status, 0);
  assert.ok(asked().includes('plugin uninstall graut@graut'));
  assert.ok(!fs.existsSync(copy));
});

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });

const SKILLS = path.join(ROOT, 'skills');
const bundledNames = () => json(path.join(GRAUT, 'sources.json')).sources.flatMap((s) => Object.keys(s.skills || {}));

test('every skill is its own folder one level down, where every agent looks', () => {
  const { sources } = json(path.join(GRAUT, 'sources.json'));
  const names = bundledNames();
  assert.strictEqual(names.length, 36);
  assert.deepStrictEqual(fs.readdirSync(SKILLS).sort(), ['graut', ...names].sort());
  // nothing deeper may look like a skill: agents that search deeper would list it
  const found = walk(SKILLS).filter((f) => path.basename(f) === 'SKILL.md').sort();
  assert.deepStrictEqual(found, ['graut', ...names].map((n) => path.join(SKILLS, n, 'SKILL.md')).sort());

  const router = read(GRAUT, 'SKILL.md');
  for (const name of names) {
    const text = read(SKILLS, name, 'SKILL.md');
    assert.match(text, new RegExp(`^---[\\s\\S]*?\\nname: *["']?${name}\\b`), name);
    assert.ok(fs.existsSync(path.join(SKILLS, name, 'UPSTREAM-LICENSE')), `${name} license`);
    assert.ok(router.includes(`\`${name}\``), `router does not mention ${name}`);
    assert.ok(!text.includes('CLAUDE_PLUGIN_ROOT}/.claude'), `${name} path`);
    assert.strictEqual(text.includes(`graut/scripts/graut.js" tools ${name}\``), Boolean(json(path.join(GRAUT, 'needs.json'))[name]), `${name} tool note`);
  }
  const playbooks = fs.readdirSync(path.join(GRAUT, 'playbooks')).sort();
  assert.deepStrictEqual(playbooks, ['ai.md', 'debug.md', 'ml.md', 'web.md']);
  for (const file of playbooks) assert.ok(router.includes(`\`${file}\``), `router does not mention ${file}`);
  assert.deepStrictEqual(Object.keys(json(path.join(GRAUT, 'levels.json'))), ['lite', 'full', 'ultra']);
  assert.deepStrictEqual(Object.keys(json(path.join(GRAUT, 'needs.json'))).filter((n) => !names.includes(n)), []);
  for (const source of sources.filter((s) => s.library)) {
    for (const item of source.library) {
      assert.ok(fs.existsSync(path.join(GRAUT, 'library', source.id, item)), `${source.id}/${item}`);
    }
  }
  assert.ok(json(path.join(ROOT, 'package.json')).files.includes('skills'));
  assert.ok(!fs.existsSync(path.join(ROOT, 'commands')), 'the plugin lists the skills themselves');
});

test('links inside the skills lead to files that exist', () => {
  const broken = [];
  for (const file of bundledNames().flatMap((n) => walk(path.join(SKILLS, n))).filter((f) => f.endsWith('.md'))) {
    const prose = fs.readFileSync(file, 'utf8').replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
    for (const [, link] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = link.split(/[#?]/)[0];
      // skip web links, template placeholders and words that are not file names
      if (!target || /^([a-z]+:|\/)|[<>{}$*]/.test(target) || !/\.[A-Za-z0-9]{1,5}$|\//.test(target)) continue;
      if (!fs.existsSync(path.join(path.dirname(file), target))) broken.push(`${path.relative(SKILLS, file)} -> ${link}`);
    }
  }
  assert.deepStrictEqual(broken, []);
});

test('the skill header reads the same to every agent', () => {
  const head = read(GRAUT, 'SKILL.md').split(/^---\s*$/m)[1];
  for (const line of head.split(/\r?\n/).filter(Boolean)) {
    const value = line.slice(line.indexOf(':') + 1).trim();
    // unquoted, ": " starts a nested mapping and " #" a comment, so strict readers skip the skill
    if (!/^["']/.test(value)) assert.doesNotMatch(value, /: | #/, line.slice(0, 40));
  }
  // Codex and others refuse a longer description
  assert.ok(/^description: (.*)$/m.exec(head)[1].length <= 1024);
});

test('release versions agree and the plugin hook points at the script', () => {
  const version = json(path.join(ROOT, 'package.json')).version;
  assert.strictEqual(json(path.join(ROOT, '.claude-plugin', 'plugin.json')).version, version);
  assert.match(read(ROOT, 'hooks', 'hooks.json'), /skills\/graut\/scripts\/graut\.js\\" hook/);
});

test('upgrade installs the newest release and refreshes a global install', () => {
  const bin = path.join(tmp, 'fakenpm');
  const log = path.join(tmp, 'npm.log');
  for (const name of ['npm', 'npx']) {
    write(
      path.join(bin, `${name}.js`),
      `require('fs').appendFileSync(${JSON.stringify(log)}, ['${name}', ...process.argv.slice(2)].join(' ') + '\\n');
if (process.argv[2] === 'view') console.log('9.8.7');`
    );
    write(path.join(bin, `${name}.cmd`), `@node "%~dp0${name}.js" %*
`);
    write(path.join(bin, name), `#!/bin/sh
exec "${process.execPath}" "$(dirname "$0")/${name}.js" "$@"
`);
    fs.chmodSync(path.join(bin, name), 0o755);
  }
  const key = Object.keys(sandbox).find((k) => k.toUpperCase() === 'PATH');
  const r = spawnSync(process.execPath, [path.join(bundle, 'scripts', 'graut.js'), 'upgrade', '--agents', 'claude,codex', '--no-activate'], {
    cwd: tmp,
    encoding: 'utf8',
    env: { ...sandbox, [key]: `${bin}${path.delimiter}${sandbox[key]}` },
  });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const asked = read(log).trim().split('\n');
  assert.ok(asked.includes('npm install -g graut-bhar-de@9.8.7'), asked.join(' | '));
  assert.ok(asked.includes('npx --yes graut-bhar-de@9.8.7 install --agents claude,codex --no-activate'), asked.join(' | '));
  assert.strictEqual(graut('upgrade', '--agents', 'x&y').status, 1);
});

// macOS and Linux get these modes from git clone and from the plugin install.
test('every script that starts with #! is runnable in git', { skip: !fs.existsSync(path.join(ROOT, '.git')) }, () => {
  const listed = execFileSync('git', ['-C', ROOT, 'ls-files', '-s', '-z'], { encoding: 'utf8', maxBuffer: 1e8 });
  const wrong = listed
    .split('\0')
    .filter((line) => line.startsWith('100644'))
    .map((line) => line.split('\t')[1])
    .filter((file) => read(ROOT, file).startsWith('#!'));
  assert.deepStrictEqual(wrong, []);
});
