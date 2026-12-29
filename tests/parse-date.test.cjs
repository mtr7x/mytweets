const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const cwd = path.resolve(__dirname, '..');

for (const date of ['2025-02-31', '2025-02-29', '2025-04-31']) {
  test(`rejects ${date} and accepts the leap day 2024-02-29`, () => {
    const result = spawnSync(process.execPath, [
      '-r', 'ts-node/register/transpile-only', 'src/index.ts',
      'tweets', '--username', 'example', '--from', '2024-02-29', '--to', date
    ], { cwd, encoding: 'utf8', input: '', timeout: 5000 });

    assert.ifError(result.error);
    assert.match(result.stderr, /Error: Invalid to date\./);
    assert.equal(result.status, 1);
  });
}
