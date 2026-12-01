import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createInfeed } from '../src/infeed.js';

test('Off blocks every intake request, aborts a pending thread read and discards its late result after re-enable', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let time = Date.UTC(2026, 0, 1);
  let resume, entered;
  const started = new Promise(resolve => { entered = resolve; });
  const urls = [];
  const thread = { id: '7', inboxId: '1', latestMessageReceivedTimestamp: new Date(time).toISOString(),
    threadAssociations: { associatedTicketId: '8' } };
  let requestSignal;
  let discover = true;
  const feed = createInfeed(db, 'synthetic', async (url, options) => {
    if (url.pathname === '/account-info/v3/details') return Response.json({ portalId: 1 });
    urls.push(new URL(url));
    if (url.pathname.endsWith('/inboxes')) return Response.json({ results: [{ id: '1', type: 'HELP_DESK' }] });
    if (url.pathname.endsWith('/threads/7')) {
      if (!discover) return new Response(null, { status: 404 });
      requestSignal = options.signal;
      entered();
      // Model a transport that delivers a response even after cancellation.
      await new Promise(resolve => { resume = resolve; });
      return Response.json(thread);
    }
    if (url.pathname.endsWith('/messages')) return Response.json({ results: [] });
    return Response.json({ results: discover ? [thread] : [] });
  }, () => time);
  await feed.poll();
  assert.equal(urls.length, 0);
  await feed.configure('enabled', true);
  const oldPoll = feed.poll();
  await started;
  const count = urls.length;
  await feed.configure('enabled', false);
  for (let tick = 0; tick < 3; tick++) {
    time += 30_000;
    await feed.poll();
  }
  assert.equal(urls.length, count);
  assert.equal(requestSignal.aborted, true);
  discover = false;
  await feed.configure('enabled', true);
  resume();
  await oldPoll;
  assert.equal(urls.length, count);
  assert.deepEqual(feed.snapshot().tickets, []);
  assert.equal(feed.snapshot().checked, null);
  await feed.poll();
  const scan = urls.findLast(url => url.searchParams.has('latestMessageTimestampAfter'));
  assert.equal(Date.parse(scan.searchParams.get('latestMessageTimestampAfter')), Date.parse(thread.latestMessageReceivedTimestamp) - 1);
});

test('Off prevents even an explicit message refresh on a previously accepted ticket', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  let calls = 0;
  const feed = createInfeed(db, 'synthetic', async () => {
    calls++;
    return Response.json({ results: [] });
  });
  db.prepare('INSERT INTO responder_tickets VALUES (?, ?, ?, ?)').run('8', '7', 1, 'held');
  assert.deepEqual(await feed.detail('8'), { paused: true });
  assert.equal(calls, 0);
});

test('Off during account verification invalidates the old release even after re-enabling', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const identity = () => Response.json({ portalId: 123 });
  const first = createInfeed(db, 'synthetic', identity);
  await first.configure('enabled', true);
  db.prepare("INSERT INTO responder_tickets VALUES ('15','2',1,'held')").run();
  let finish;
  let calls = 0;
  const restarted = createInfeed(db, 'rotated-test-key', () => ++calls === 1
    ? new Promise(resolve => { finish = resolve; }) : identity());
  const oldRelease = restarted.release('15');
  await restarted.configure('enabled', false);
  await assert.rejects(restarted.release('15'), /Infeed to be on/);
  assert.equal(calls, 1);
  await restarted.configure('enabled', true);
  finish(identity());
  await assert.rejects(oldRelease, /Infeed to be on/);
  assert.equal(restarted.snapshot().tickets[0].state, 'held');
  assert.equal(db.prepare('SELECT count(*) AS n FROM release_notes').get().n, 0);
  await Promise.all([restarted.release('15'), restarted.release('15')]);
  assert.equal(restarted.snapshot().tickets[0].state, 'manual');
  assert.equal(db.prepare('SELECT count(*) AS n FROM release_notes').get().n, 1);
});
