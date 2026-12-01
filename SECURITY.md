# Security policy

Security review currently focuses on main and the most recent experimental prerelease. The maintainer assesses fixes individually. Older previews have no promised backports or response time. Use this application on loopback with synthetic data and specifically authorized test accounts. The [operating and restore restrictions](README.md#business-area-storage) apply.

## Confidential reporting

Sign in to GitHub and use [Report a vulnerability](https://github.com/microtool-io/mt-support-ops/security/advisories/new) to send a confidential report to the maintainer, who monitors and triages submissions. Keep vulnerability details and sensitive evidence in the private report. Redact credentials before sharing evidence.

Provide the affected version or commit, operating system, synthetic reproduction conditions and observed impact. Redact service keys, authorization headers, account and ticket identifiers, customer messages, screenshots, private URLs, databases and backups.

## Suspected credential exposure

Stop the affected test installation. Have the authorized account administrator promptly revoke or rotate the exposed key and review recent provider activity. Remove the value from public material where possible. Treat previously published material as accessible. Replace the server secret, verify the intended account with a new key and use only the needed scopes. Infeed Off may allow previously accepted notes to finish. Handle history changes and disclosures with the maintainer.
