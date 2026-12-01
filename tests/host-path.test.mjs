import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdtemp, mkdir, rm, realpath } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const windows = { skip: process.platform !== 'win32', timeout: 90000 };
const ps = args => execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], { encoding: 'utf8', windowsHide: true, timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
const preflight = (dir, extra = []) => JSON.parse(ps(['-File', 'desktop/GeminiNiang.ps1', '-CheckOnly', '-StateDir', dir, ...extra]));
async function fixture(t) {
  const dir = await realpath(await mkdtemp(path.join(os.tmpdir(), 'gemini-host-path-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const state = path.join(dir, 'state with spaces 中文'); await mkdir(state);
  const a = path.join(dir, 'custom app A', 'Antigravity.exe'), b = path.join(dir, 'custom app B 中文', 'Antigravity.exe');
  for (const file of [a, b]) { await mkdir(path.dirname(file)); await writeFile(file, 'Path fixture only. Never execute.'); }
  return { dir, state, a, b, config: path.join(state, 'config.json') };
}

test('host path selection: explicit > persisted > default; invalid and removed paths never redirect', windows, async t => {
  const f = await fixture(t);
  assert.equal(preflight(f.state).hostPathSource, 'default');
  await writeFile(f.config, JSON.stringify({ hostExecutablePath: f.a }));
  let r = preflight(f.state); assert.equal(r.hostPathSource, 'config'); assert.equal(r.hostExecutablePath, f.a); assert.equal(r.hostExecutableExists, true);
  r = preflight(f.state, ['-HostExecutablePath', f.b]); assert.equal(r.hostPathSource, 'explicit'); assert.equal(r.hostExecutablePath, f.b);
  assert.equal(JSON.parse(await readFile(f.config, 'utf8')).hostExecutablePath, f.a, 'temporary override does not persist');
  const missing = path.join(f.dir, 'removed app', 'Antigravity.exe');
  await writeFile(f.config, JSON.stringify({ hostExecutablePath: missing }));
  r = preflight(f.state); assert.equal(r.hostExecutableExists, false); assert.equal(r.hostExecutablePath, missing); assert.equal(r.host, null);
  for (const invalid of ['relative/Antigravity.exe', 'C:Antigravity.exe', path.join(f.dir, 'not-antigravity.exe'), 123, '']) {
    await writeFile(f.config, JSON.stringify({ hostExecutablePath: invalid }));
    assert.throws(() => preflight(f.state), /Antigravity host/);
  }
  // Explicit, valid repair path wins even when the old local JSON is damaged.
  await writeFile(f.config, 'broken JSON');
  assert.equal(preflight(f.state, ['-HostExecutablePath', f.b]).hostExecutablePath, f.b);
});

test('installer persists custom host, preserves other keys and backups; CheckOnly and missing paths are non-mutating', windows, async t => {
  const f = await fixture(t), cli = path.join(f.dir, 'fake-cli.cmd');
  await writeFile(cli, '@echo off\r\nif "%~1"=="--version" (echo 1.5.18& exit /b 0)\r\nif "%~1"=="plugin" if "%~2"=="validate" exit /b 0\r\nexit /b 17\r\n');
  const old = JSON.stringify({ customKey: 'keep', hostExecutablePath: f.a }); await writeFile(f.config, old);
  const args = ['-File', 'scripts/Install-GeminiNiang.ps1', '-AgyPath', cli, '-StateDir', f.state];
  ps([...args, '-HostExecutablePath', f.b, '-CheckOnly']); assert.equal(await readFile(f.config, 'utf8'), old);
  ps([...args, '-HostExecutablePath', f.b]);
  let config = JSON.parse(await readFile(f.config, 'utf8')); assert.equal(config.hostExecutablePath, f.b); assert.equal(config.customKey, 'keep');
  const { readdir } = await import('node:fs/promises');
  const backups = (await readdir(f.state)).filter(n => /^config\.json\.\d+\.bak$/.test(n)); assert.equal(backups.length, 1);
  assert.equal(await readFile(path.join(f.state, backups[0]), 'utf8'), old);
  ps(args); config = JSON.parse(await readFile(f.config, 'utf8')); assert.equal(config.hostExecutablePath, f.b, 'reinstall without override retains choice');
  const before = await readFile(f.config);
  assert.throws(() => ps([...args, '-HostExecutablePath', path.join(f.dir, 'missing', 'Antigravity.exe')]), /does not exist/);
  assert.deepEqual(await readFile(f.config), before);
  // Exercise recovery on an extra copy, never on production configuration.
  const restored = path.join(f.dir, 'restored-config.json'); await writeFile(restored, await readFile(path.join(f.state, backups[0])));
  assert.equal(await readFile(restored, 'utf8'), old);
});

test('native launcher transports Unicode, spaces and trailing slash; restart reloads saved host', windows, async t => {
  const f = await fixture(t);
  await writeFile(f.config, JSON.stringify({ hostExecutablePath: f.a }));
  await writeFile(path.join(f.state, 'preferences.json'), JSON.stringify({ followHost: false, collapsed: true, soundOn: false }));
  const original = await readFile(f.config), runtimeFile = path.join(f.state, 'widget-runtime.json');
  async function run(extra, source, expected) {
    ps(['-File', 'scripts/Start-GeminiNiang.ps1', '-StateDir', f.state + path.sep, '-TestMode', '-NoRefresh', '-AutoCloseSeconds', '4', ...extra]);
    let runtime;
    try {
      const deadline = Date.now() + 12000;
      while (Date.now() < deadline) {
        runtime = await readFile(runtimeFile, 'utf8').then(JSON.parse).catch(() => null);
        if (runtime) break;
        await new Promise(r => setTimeout(r, 100));
      }
      assert.ok(runtime, 'runtime appears at the exact requested state path');
      assert.equal(runtime.hostPathSource, source); assert.equal(runtime.testHostExecutablePath, expected);
      assert.equal(runtime.testMode, true); assert.equal(runtime.systemRhythmActive, false); assert.equal(runtime.soundOn, false);
    } finally {
      await writeFile(path.join(f.state, 'stop.flag'), 'stop');
      const until = Date.now() + 8000;
      while (Date.now() < until && await readFile(runtimeFile).then(() => true).catch(() => false)) await new Promise(r => setTimeout(r, 100));
    }
    assert.equal(await readFile(runtimeFile).then(() => true).catch(() => false), false, 'native app exited and removed its own runtime');
    if (runtime) assert.throws(() => process.kill(runtime.pid, 0), /ESRCH/);
  }
  await run(['-HostExecutablePath', f.b], 'explicit', f.b);
  assert.deepEqual(await readFile(f.config), original);
  await run([], 'config', f.a);
  assert.deepEqual(await readFile(f.config), original);
});

test('host path wiring and all Gemini version declarations agree', async () => {
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  const plugin = JSON.parse(await readFile('antigravity/plugin.json', 'utf8'));
  assert.equal(pkg.version, lock.version); assert.equal(pkg.version, lock.packages[''].version); assert.equal(pkg.version, plugin.version);
  assert.match(await readFile('antigravity/scripts/mcp.mjs', 'utf8'), new RegExp(`version: '${pkg.version.replaceAll('.', '\\.')}'`));
  assert.match(await readFile('desktop/Host.cs', 'utf8'), /case "--host-executable"/);
  assert.match(await readFile('scripts/Start-GeminiNiang.ps1', 'utf8'), /ConvertTo-GeminiNativeArgument/);
});
