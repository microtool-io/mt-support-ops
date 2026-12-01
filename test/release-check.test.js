import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyRelease } from '../scripts/verify-release.js';

test('release verification binds the manifest, install example, unused tag and CI jobs to one commit', () => {
  const sha = 'a'.repeat(40);
  const remote = 'https://github.com/microtool-io/mt-support-ops.git';
  const files = { 'package.json': '{"version":"0.2.0-rc.1"}', 'CHANGELOG.md': '## [0.2.0-rc.1] - 2026-11-30',
    'README.md': 'git clone --branch v0.2.0-rc.1 --depth 1 ' + remote };
  const names = ['ubuntu-24.04', 'macos-latest', 'windows-latest', 'ubuntu-24.04 minimum'];
  const jobs = names.map(name => ({ name: 'smoke-test (' + name + ')', conclusion: 'success' }));
  const run = { path: '.github/workflows/smoke-test.yml', event: 'push', head_branch: 'main', head_sha: sha,
    status: 'completed', conclusion: 'success', run_attempt: 1 };
  let remoteTag = '';
  function command(program, args) {
    if (program === 'gh') return JSON.stringify(args[1].endsWith('per_page=100') ? { jobs } : run);
    if (args.includes('--show-prefix') || args[0] === 'status') return '';
    if (args[0] === 'remote') return remote;
    if (args[0] === 'rev-parse') return sha;
    if (args[0] === 'ls-remote') return remoteTag;
    throw new Error('Unexpected command');
  }
  const verify = (tag = 'v0.2.0-rc.1') => verifyRelease([tag, sha, '123'], command, name => files[name]);
  assert.match(verify(), /verified at/);
  assert.throws(() => verify('v0.1.5'), /manifest/);
  for (const tag of ['v0.02.0', 'v0.2.0-rc.01', 'v0.2.0-a..b']) assert.throws(() => verify(tag), /Usage/);
  files['CHANGELOG.md'] += '\n' + files['CHANGELOG.md'];
  assert.throws(verify, /changelog/);
  files['CHANGELOG.md'] = files['CHANGELOG.md'].split('\n')[0];
  files['README.md'] = files['README.md'].replace('v0.2.0-rc.1', 'v0.1.4');
  assert.throws(verify, /installation/);
  files['README.md'] = files['README.md'].replace('v0.1.4', 'v0.2.0-rc.1');
  remoteTag = sha;
  assert.throws(verify, /already exists/);
  remoteTag = '';
  run.head_sha = 'b'.repeat(40);
  assert.throws(verify, /exact release commit/);
  run.head_sha = sha;
  jobs[3].conclusion = 'skipped';
  assert.throws(verify, /platform and runtime/);
});
