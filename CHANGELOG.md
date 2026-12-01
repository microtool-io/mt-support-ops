# Changelog

## [0.2.0] - 2026-12-01

Experimental prerelease for controlled local development with synthetic data or a specifically authorized test account.

- Fixed intake losing queued threads when the provider returned incomplete identity information. Unresolved work survives restart and can complete on a valid retry.
- **Changed write consent.** Infeed Off blocks all new manual and automatic releases. Held tickets remain held. Accepted notes can still finish or reconcile across Off and restart.
- **Changed upgrade behavior.** Existing directories with historical provider records whose origin cannot be established stay local-only, even if an older version later saved an account binding. Preserve the directory and use a fresh, empty private directory for new provider operations.
- Added CI coverage at the minimum Node.js 24 runtime and a read-only release consistency check.
- Documented the one-process operating restriction and the requirement to keep older restores isolated and credential-free. External evaluation and verified restore remain deferred.

For installation and upgrade steps, see [Run locally](README.md#run-locally) and [Upgrading from 0.1.x](README.md#upgrading-from-01x).

Published previews are listed in the [GitHub release history](https://github.com/microtool-io/mt-support-ops/releases).
