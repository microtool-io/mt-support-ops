# Contributing to mt-support-ops

Development currently targets one trusted local operator, synthetic data and one running server per private data directory. See the [README](README.md) for setup, credential handling and the restrictions on upgrades and restores.

## Change and review

1. Confirm the Git root with `git rev-parse --show-toplevel`, the origin with `git remote get-url origin`, and the branch and pending work with `git status --short --branch`. The project is `microtool-io/mt-support-ops`. A parent workspace can be an unrelated repository.
2. Describe the requirement, scope and examples of success in the issue or PR. For persistence or external writes, include account ownership, concurrency, retries, uncertain outcomes and upgrade effects. Keep documentation corrections proportionate.
3. Branch from verified main. Preserve other work in place and use a separate worktree when it overlaps. Prefer a small change with a regression test that fails for the original defect.
4. Run relevant checks and inspect the diff. Record the runtime, platform, commands, results, limitations and documentation or release effects. Update the changelog for user-visible changes.
5. Integrate through a short-lived branch and PR with successful applicable checks. A sole maintainer reviews the diff and can merge without independent approvals. Apply the same routine checks to administrators. A commit records a local snapshot, a push shares it, and a merge changes main.

Use sanitized public issues for normal bugs and proposals. Follow [SECURITY.md](SECURITY.md) for confidential problems. The maintainer triages as capacity allows.

## Structure and verification

`src/main.js` starts the loopback server and timers. `areas.js` owns the private store setup, `hubspot.js` checks connection status, `infeed.js` owns intake and consent, and `release-notes.js` verifies account binding and delivers notes. Keep provider calls on the server, outside SQLite transactions. Commit decisions and their outgoing jobs together. Treat provider content as untrusted. The plain browser client lives in `public/`. Add dependencies only for a demonstrated need.

Run `node --test` from the root with a supported Node 24 runtime. The suite uses temporary data, local HTTP servers and explicit synthetic providers. It exercises npm startup, storage, consent, retry and recovery. Use `node --check public/sidebar.js` for browser syntax and a real browser with synthetic data for UI, navigation or consent changes. CI checks all tracked JavaScript, three OSes at the maintained patch, and Linux at the floor. Review the current Node security release and upstream action pins when preparing a release. Keep all checks credential-free. Live sandbox work needs explicit authorization covering the account and the intended operations.

**Definition of Done.** The change meets its acceptance examples, respects scope, architecture, security and data integrity, and handles relevant failures. Regression checks have run, affected guidance is current, the diff is reviewed, compatibility and release implications are recorded, and integration conditions are satisfied. Record incomplete verification as partial and name the outstanding check. Integration, publication and deployment have separate completion criteria.

## Version and release policy

Use [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html) with the following project convention during 0.x. Choose a patch for compatible fixes or maintenance. Choose a minor for new features or incompatible changes and call out breaking behavior. Assess supported platforms and runtimes, launch/configuration, persistent data and upgrades, UI controls and external side effects. HTTP routes serve the bundled client and currently carry no independent public API commitment. Use an `-rc.N` identifier for a separately tested candidate. A GitHub prerelease flag describes the release audience.

Keep `package.json` private and canonical for the version. Any future UI version must derive from it. Routine commits can share a version. The v0.1.2–v0.1.4 snapshots contain manifest 0.1.1. Use their published tags to identify them and preserve all historical tags and release records.

1. On a deliberate release decision, select scope and version, update the manifest, turn the relevant Unreleased entries into one `## [X.Y.Z] - YYYY-MM-DD` heading, and update the README tagged clone command. Describe functionality, fixes, compatibility, installation/upgrade steps, limitations and audience.
2. Review and integrate preparation through a PR. Record the full commit SHA, local verification and the successful main push CI run for that SHA. Repeat affected startup, browser and upgrade checks from a clean checkout. Restored-data use remains restricted until its separate evaluation gate is complete.
3. In the clean checkout run `node scripts/verify-release.js vX.Y.Z FULL_COMMIT MAIN_CI_RUN_ID`. Release preparation requires Git, GitHub CLI read access and network access to the canonical repository. The command checks manifest, changelog, install command, unused remote tag and the successful jobs for the selected commit. It performs read-only checks. Present evidence for approval.
4. With explicit publication approval, recheck, create an annotated tag on that exact SHA, push only the intended tag and publish the GitHub prerelease using the changelog, verification evidence and exact-tag installation instructions. Confirm the remote tag peels to the approved commit. Leave previously published tags in place. Operators choose independently whether and where to install a release.

At 1.0, define a stable public contract and compatibility commitment, demonstrate supported platforms and safe upgrade/recovery, resolve or explicitly disposition high-impact defects, and accept ongoing maintenance. Apply normal major/minor/patch rules for the stable contract. Production suitability requires a separate assessment.
