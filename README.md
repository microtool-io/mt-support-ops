# mt-support-ops

An early-stage, independently maintained support operations workspace. Create local business areas, inspect a HubSpot test connection and route incoming Help Desk tickets into a held or released queue. A release can add a verified internal CRM note. “AI Responder” is the label for a deterministic action. The application currently runs no language model.

Use this preview for controlled local development with synthetic data or a specifically authorized test account. The server listens on loopback and trusts the local operator. Shared deployments, real customer operations and unrestricted external evaluation require further access-control and recovery work.

## Run locally

On Windows, macOS and Linux, use a maintained, security-patched Node.js 24.x with npm. The compatibility floor is 24.14.0. That version emits an experimental SQLite warning. You can skip `npm install` because the shell has no package dependencies.

```sh
git clone https://github.com/microtool-io/mt-support-ops.git
cd mt-support-ops
npm start
```

The instructions above follow development on main. Once the v0.2.0 experimental prerelease is published, use the following command from a new parent directory to retrieve that exact snapshot.

```sh
git clone --branch v0.2.0 --depth 1 https://github.com/microtool-io/mt-support-ops.git
cd mt-support-ops
git rev-parse HEAD
```

Compare the printed commit with the one in the [published release notes](https://github.com/microtool-io/mt-support-ops/releases). For a fresh installation, set `MT_DATA_DIR` to an empty private directory and run `npm start`. For an existing installation, follow [Upgrading from 0.1.x](#upgrading-from-01x).

Open <http://127.0.0.1:4318>. Click **+** beside **Business areas**, enter a sample name, and choose **Create area**. Refresh and select the saved area in the sidebar to reopen it. Press Ctrl+C in the terminal to stop the server.

Opening `public/index.html` directly previews the shell. Saving and loading business areas requires the server.

## Business area storage

Run the server to create and reopen business areas. Each installation stores its areas in
`areas.sqlite` under `~/.local/share/mt-support-ops` by default. To choose another
location, set `MT_DATA_DIR` to an absolute path outside the checkout. Use a dedicated,
persistent local directory private to the server account (0700 on Unix). Keep that
path when replacing or updating the application. Give independent installations
different directories. Area names accept up to 100 UTF-16 code units after trimming.

**Run one server process per installation data directory.** Stop the previous process before an upgrade. This restriction relies on the operator. On Windows, use an account-private directory and check its ACLs.

**Recovery restriction.** Open an older restored database only in isolated, credential-free storage. A saved pending job can predate an accepted external note. Keep the provider credential absent and never resume provider operations from the restored copy. Reconciliation or quarantine of restored jobs and verified account ownership are prerequisites for resumption. The application cannot detect arbitrary restoration. Restore verification and coordinated shutdown are deferred.

## Upgrading from 0.1.x

Stop the old server before starting v0.2.0, then reload any open browser tabs. Choose the data directory before running `npm start`.

- **Historical HubSpot records.** Older versions could save an account binding after collecting data. If the directory contains historical tickets, pending work, checkpoints or note jobs whose ownership cannot be verified, v0.2.0 preserves them for local inspection and blocks provider reads, new releases and delivery of old notes from those records. Keep the key unset when inspecting that directory. For new provider activity, use a fresh, empty, private `MT_DATA_DIR` and enable Infeed with the intended test account. Opening the old directory in older software with a credential bypasses this protection.
- **Empty, previously bound directory.** Reuse it with its original account. Once v0.2.0 establishes ownership before the first record, the saved queue can resume after a restart or same-account key rotation.
- **Release consent.** Turn Infeed on before releasing a held ticket. Switching it off pauses new manual and automatic releases. Held tickets stay held. On a verified installation, notes accepted before Off can finish or reconcile after a restart. Historical release decisions are never backfilled.

For restored copies, follow the [credential-free recovery restriction](#business-area-storage).

## Check a HubSpot connection

Use a HubSpot developer test account with Help Desk set up and sample data. A
HubSpot Super Admin or a user with Developer tools access can create a [Service
Key](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/account-service-keys)
under **Development → Keys → Service Keys**. Give it a descriptive name such as
`AI Responder` and grant `conversations.read` for intake, `crm.objects.tickets.write` to create notes and `crm.objects.tickets.read` to verify them. HubSpot uses the key name
in the **Created via** label on new notes. This scope can also read conversations. The app's check
requests only inbox metadata.

### Configure a controlled test installation

Store the authorized test account's Service Key in operator-managed secret storage. Configure
the service to inject it as `HUBSPOT_SERVICE_KEY` at every start, grant secret
access only to the app's service identity and authorized administrators, and
use the standard `npm start` command. Use only synthetic or specifically authorized test data in this preview. Without a configured
key the workspace starts with HubSpot disconnected.

### Verify and rotate

Open <http://127.0.0.1:4318> and choose **Settings → Connections → Check connection**.
A successful check shows **Help Desk inbox found** with the local time of the check and adds a **HubSpot**
section below **Business areas** in the sidebar. Select **Help Desk Responder**
to open its workspace. The app also checks the connection when the page loads. If HubSpot is reachable
and no Help Desk inbox appears, check that Help Desk is set up in the account
that issued the key.

Keep the value out of the repository, browser
configuration, and logs. To rotate it, replace the server secret and restart
the app, then test the new key before expiring the old one in HubSpot. Delete
an unused key from **Service Keys** in HubSpot.

## Try the Help Desk Responder infeed

1. In **Help Desk Responder**, select the **Infeed** row to open **Tickets**. **Hold for manual release** starts on. Return to **Help Desk Responder** and switch **Infeed** on.
2. Send a fresh test message through a channel connected to the sandbox Help Desk so HubSpot creates a new ticket and conversation. Use a new conversation for each test. A manually created CRM ticket without an incoming conversation is outside this infeed.
3. Open **Tickets**. While Infeed is on, the running server checks HubSpot every 30 seconds, even with the browser closed. The page refreshes the queue every five seconds. Select a ticket number to read an incoming plain-text message and inspect the prepared action.

| Infeed at arrival | Hold at arrival | Local result |
| --- | --- | --- |
| Off | Either | Skip the ticket. |
| On | On | Show **Held**. Selecting **Release** records a manual decision and queues an internal note on the same HubSpot connection. |
| On | Off | Release automatically and queue an AI Responder note for that ticket. |

Arrival is the time of the first incoming customer message in the ticket’s first linked conversation. A thread can start with an outgoing message. The first customer reply then determines which Infeed and Hold settings apply. Spam, archived threads and regular inboxes are excluded. The ticket ID prevents duplicate decisions across retries and restarts.

The server reads Help Desk activity in timestamp order. Each inbox saves its page cursor and the queued thread IDs together in the private installation database. Scans overlap by 15 minutes. Once discovered, a conversation awaiting its ticket link stays in the queue beyond that window. The server retries it with increasing delays of up to one hour while Infeed is on. Turning Infeed off cancels active intake requests and pauses all responder reads of HubSpot ticket messages. Turning it back on resumes discovery from the saved checkpoint. Tickets first received during an Off interval are excluded, even if discovered later. Existing ticket decisions survive settings changes and upgrades.

The Conversations API is used for reads. Manual and automatic releases can add an internal CRM note. Neither release mode sends a customer reply or changes the HubSpot ticket status. Ticket and thread IDs, arrival times, settings and decisions persist in the installation’s private SQLite database. The panel loads message text on demand and displays up to 8,000 characters. Keep a separate data directory per HubSpot account and restrict access to the server and its backups.

### Add a HubSpot note on release

Turning on Infeed enables note delivery on the same connection. The connection check verifies inbox access. The app verifies each write separately by reading the note back from its ticket. HubSpot ticket-write permission also grants wider ticket access, so grant it only to the intended service key.

With Hold on, open a held ticket and choose **Release**. With Hold off, the responder releases new tickets automatically. The note identifies which release occurred. The app saves the decision and a unique note reference together. The ticket panel shows delivery progress and confirms when the internal **AI Responder** note is verified on the ticket. If the server loses the create response, it checks the ticket for that reference after restart. An uncertain send is never automatically repeated. If the panel asks for review, inspect the ticket timeline before taking further action.

Use one private data directory per HubSpot account. Turning on Infeed binds delivery to the verified account. After a restart, the server checks the configured key against that account before resuming intake, reading a ticket or processing a release. A rotated key for the same account resumes the saved queue. If the account differs, restore a key for the original account and restart. Switching Infeed off stops discovery, message reads and all new manual and automatic releases. Held tickets remain held until Infeed is on again. An accepted note can still finish delivery or reconcile while Off, including after a restart. To pause new releases, use Infeed Off. It does not cancel an already accepted external write. The ticket list distinguishes pending, permission errors, review and verified delivery. In HubSpot, open the ticket record and choose **Activities → Notes** to see the CRM note.

[HubSpot note delivery test history](docs/hubspot-release-notes.md)

## Run the tests

From the repository root, run the storage, HubSpot, and shell checks. The storage
and shell checks use temporary data directories. The HubSpot tests use mocked
responses and need no key. The startup check uses an available loopback port.

```sh
node --test
```

## Contributing and reporting

See [CONTRIBUTING.md](CONTRIBUTING.md) for development, testing and releases, [SECURITY.md](SECURITY.md) for confidential reporting, and [CHANGELOG.md](CHANGELOG.md) for user-visible changes. The project is distributed under the [MIT license](LICENSE).

## Collapse and expand motion

Use `var(--motion-collapse-expand)` as the timing for collapse and expand transitions, for example `transition: inline-size var(--motion-collapse-expand)`. The default in [style.css](public/style.css) is 240 ms with `cubic-bezier(0.4, 0, 0.2, 1)`. It becomes instant when the user prefers reduced motion. [View the recorded sidebar transition](docs/sidebar-motion.gif).
