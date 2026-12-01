import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const repo = 'microtool-io/mt-support-ops';
const remote = 'https://github.com/' + repo + '.git';
const workflow = '.github/workflows/smoke-test.yml';
const checks = ['ubuntu-24.04', 'macos-latest', 'windows-latest', 'ubuntu-24.04 minimum']
  .map(label => 'smoke-test (' + label + ')');

function command(program, args) {
  return execFileSync(program, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function verifyRelease([tag, commit, runId, ...extra], run = command, read = readFileSync) {
  const versionTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.exec(tag);
  const paddedPrerelease = versionTag?.[1]?.split('.').some(id => /^0\d+$/.test(id));
  if (!versionTag || paddedPrerelease || !/^[0-9a-f]{40}$/.test(commit)
      || !/^\d+$/.test(runId) || extra.length) {
    throw new Error('Usage: node scripts/verify-release.js vVERSION FULL_COMMIT MAIN_CI_RUN_ID');
  }
  if (run('git', ['rev-parse', '--show-prefix']) !== '' ||
      ![remote, 'git@github.com:' + repo + '.git'].includes(run('git', ['remote', 'get-url', 'origin']))) {
    throw new Error('Run from the root of the canonical repository checkout.');
  }
  if (run('git', ['rev-parse', 'HEAD']) !== commit) throw new Error('Check out the selected release commit.');
  const version = JSON.parse(read('package.json', 'utf8')).version;
  if (tag !== 'v' + version) throw new Error('Proposed tag differs from the manifest version.');
  if (run('git', ['status', '--porcelain', '--untracked-files=all'])) throw new Error('Use a clean release checkout.');
  const headings = read('CHANGELOG.md', 'utf8').split(/\r?\n/).filter(line =>
    /^## \[([^\]]+)\] - \d{4}-\d{2}-\d{2}$/.exec(line)?.[1] === version);
  if (headings.length !== 1) throw new Error('Expected exactly one dated changelog heading for this version.');
  const install = read('README.md', 'utf8').split(/\r?\n/).filter(line => line.startsWith('git clone --branch '));
  if (install.length !== 1 || install[0] !== 'git clone --branch ' + tag + ' --depth 1 ' + remote) {
    throw new Error('Update the tagged installation command to identify this release.');
  }
  if (run('git', ['ls-remote', '--refs', '--tags', remote, 'refs/tags/' + tag])) {
    throw new Error('The proposed tag already exists on the public repository.');
  }
  const result = JSON.parse(run('gh', ['api', 'repos/' + repo + '/actions/runs/' + runId]));
  if (result.path !== workflow || result.event !== 'push' || result.head_branch !== 'main' ||
      result.head_sha !== commit || result.status !== 'completed' || result.conclusion !== 'success') {
    throw new Error('Require a successful main workflow run for the exact release commit.');
  }
  const jobs = JSON.parse(run('gh', ['api', 'repos/' + repo + '/actions/runs/' + runId +
    '/attempts/' + result.run_attempt + '/jobs?per_page=100'])).jobs;
  if (!checks.every(name => jobs.some(job => job.name === name && job.conclusion === 'success'))) {
    throw new Error('The selected run must pass all required platform and runtime checks.');
  }
  return tag + ' verified at ' + commit + ' using https://github.com/' + repo + '/actions/runs/' + runId;
}

if (import.meta.main) {
  try {
    console.log(verifyRelease(process.argv.slice(2)));
  } catch (error) {
    console.error(error.status !== undefined ? 'Could not verify Git or GitHub evidence.' : error.message);
    process.exitCode = 1;
  }
}
