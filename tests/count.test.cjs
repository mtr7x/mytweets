const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const { test } = require('node:test');

const cli = resolve(__dirname, '../src/index.ts');

for (const command of ['bookmarks', 'all']) {
  test(`${command} requires a positive whole count`, () => {
    // An invalid date stops accepted counts before authentication.
    const run = (...args) => spawnSync(process.execPath, [
      '-r', 'ts-node/register/transpile-only', cli, command,
      '--username', 'test', '--from', 'invalid', ...args
    ], { encoding: 'utf8', timeout: 5000 });

    for (const value of ['2.5', '1e3', '10abc', '0', '-1']) {
      const result = run(`--count=${value}`);
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, /Count must be a positive whole number/, value);
    }

    for (const args of [[], ['--count', '7']]) {
      const result = run(...args);
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, /Invalid from date/);
    }
  });
}
