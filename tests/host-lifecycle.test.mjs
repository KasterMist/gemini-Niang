import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, writeFile, mkdtemp, mkdir, rm, realpath } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

test('custom-path native host fixture: follow, minimize, 2x2 loading, hide, restore and close', { skip: process.platform !== 'win32', timeout: 90000 }, async t => {
  const dir = await realpath(await mkdtemp(path.join(os.tmpdir(), 'gemini-host-lifecycle-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const app = path.join(dir, 'custom app 中文'); await mkdir(app);
  const exe = path.join(app, 'Antigravity.exe'), command = path.join(dir, 'command.txt'), ready = path.join(dir, 'ready.txt');
  const state = path.join(dir, 'state'); await mkdir(state);
  const ps = args => execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], { encoding: 'utf8', windowsHide: true, timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
  ps(['-File', 'tests/build-host-fixture.ps1', '-OutputPath', exe]);
  const fixture = spawn(exe, [command, ready], { windowsHide: false, stdio: 'ignore' }), fixtureExit = once(fixture, 'exit');
  const runtimeFile = path.join(state, 'widget-runtime.json');
  async function until(read, predicate) {
    const deadline = Date.now() + 12000; let last;
    while (Date.now() < deadline) { const data = await read().catch(() => null); if (data) last = data; if (data && predicate(data)) return data; await new Promise(r => setTimeout(r, 100)); }
    throw new Error(`Host lifecycle timed out; last observation: ${JSON.stringify(last)}`);
  }
  const runtime = () => readFile(runtimeFile, 'utf8').then(JSON.parse);
  let widgetPid;
  try {
    const handle = Number(await until(() => readFile(ready, 'utf8'), s => Number(s) > 0));
    await writeFile(path.join(state, 'preferences.json'), JSON.stringify({ followHost: true, soundOn: false }));
    await writeFile(path.join(state, 'config.json'), JSON.stringify({ hostExecutablePath: exe }));
    ps(['-File', 'scripts/Start-GeminiNiang.ps1', '-StateDir', state, '-TestMode', '-NoRefresh', '-AutoCloseSeconds', '50']);
    let r = await until(runtime, s => s.host === handle && s.nativeVisible); widgetPid = r.pid;
    assert.equal(r.hostPathSource, 'config'); assert.equal(r.testHostExecutablePath, exe);
    const transitions = [];
    for (const [mode, visible] of [['minimized', false], ['normal', true], ['small', false], ['normal', true], ['hidden', false], ['normal', true], ['close', false]]) {
      const after = Date.now(); await writeFile(command, mode);
      r = await until(runtime, s => Date.parse(s.at) >= after && s.nativeVisible === visible && (visible ? s.host === handle : s.host === 0));
      assert.equal(r.systemRhythmActive, false); assert.equal(r.soundOn, false);
      transitions.push({ mode, visible: r.nativeVisible });
    }
    assert.equal((await fixtureExit)[0], 0);
    assert.equal(transitions.length, 7);
    assert.equal(await readFile(path.join(state, 'widget-error.txt'), 'utf8').catch(() => ''), '');
  } finally {
    await writeFile(path.join(state, 'stop.flag'), 'stop');
    if (fixture.exitCode === null) { await writeFile(command, 'close'); await Promise.race([fixtureExit, new Promise(r => setTimeout(r, 2000))]); }
    if (fixture.exitCode === null) { fixture.kill(); await fixtureExit; }
    widgetPid ??= (await runtime().catch(() => null))?.pid;
    if (widgetPid) {
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline && await readFile(runtimeFile).then(() => true).catch(() => false)) await new Promise(r => setTimeout(r, 100));
      assert.equal(await readFile(runtimeFile).then(() => true).catch(() => false), false);
    }
  }
});
