import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Command } from 'commander';
import type { TweetData } from '../src/types';

test('--to includes the entire UTC end day and excludes the next day', async (t) => {
  const auth: typeof import('../src/auth') = require('../src/auth');
  const csv: typeof import('../src/export') = require('../src/export');
  t.mock.method(auth, 'getAuthCookies', async () => ({ auth_token: 'test', ct0: 'test' }));
  const exported = t.mock.method(csv, 'exportToCSV', async (_items: TweetData[]) => {});

  const entries = [
    '2026-02-01T00:00:00.000Z',
    '2026-01-31T23:59:59.999Z',
    '2026-01-31T00:00:00.000Z'
  ].map((created_at, i) => ({
    content: { itemContent: { tweet_results: { result: { legacy: { id_str: String(i), created_at } } } } }
  }));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url === 'https://x.com/home') return new Response();
    return Response.json({
      data: { bookmark_timeline_v2: { timeline: { instructions: [{ type: 'TimelineAddEntries', entries }] } } }
    });
  });

  // Use Commander's async parser to wait for the CLI action without changing its entry point.
  let action: Promise<Command> | undefined;
  const cli = ['node', 'mytweets', 'bookmarks', '--from', '2026-01-31', '--to', '2026-01-31'];
  t.mock.method(Command.prototype, 'parse', function (this: Command) {
    action = this.parseAsync(cli);
    return this;
  });
  require('../src/index');
  await action;

  assert.equal(exported.mock.callCount(), 1);
  const [items] = exported.mock.calls[0].arguments;
  assert.deepEqual(items.map((item) => item.tweet_date), [
    '2026-01-31T23:59:59.999Z',
    '2026-01-31T00:00:00.000Z'
  ]);
});
