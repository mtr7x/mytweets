import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchBookmarks } from '../src/api';

test('--to includes the entire UTC end day but not the next day', async (t) => {
  const entries = [
    ['next-day', '2026-02-01T00:00:00.000Z'],
    ['end-of-day', '2026-01-31T23:59:59.999Z'],
    ['start-of-day', '2026-01-31T00:00:00.000Z'],
    ['previous-day', '2026-01-30T23:59:59.999Z'],
  ].map(([rest_id, created_at]) => ({
    content: { itemContent: { tweet_results: { result: { rest_id, legacy: { created_at } } } } },
  }));

  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url === 'https://x.com/home') return new Response();
    return Response.json({
      data: { bookmark_timeline_v2: { timeline: {
        instructions: [{ type: 'TimelineAddEntries', entries }],
      } } },
    });
  });

  const date = new Date('2026-01-31');
  const items = await fetchBookmarks({
    cookies: { auth_token: '', ct0: '' },
    username: 'me',
    count: 10,
    fromDate: date,
    toDate: date,
  });

  assert.deepEqual(items.map((item) => item.tweet_date), [
    '2026-01-31T23:59:59.999Z',
    '2026-01-31T00:00:00.000Z',
  ]);
});
