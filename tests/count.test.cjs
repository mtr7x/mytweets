const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { test } = require('node:test');

function runCli(...args) {
  const root = path.resolve(__dirname, '..');
  const result = spawnSync(process.execPath, ['-r', 'ts-node/register/transpile-only', 'src/index.ts', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 5000
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stderr);
  return result.stderr;
}

for (const command of ['tweets', 'replies', 'bookmarks', 'all']) {
  test(`${command} rejects invalid counts before other validation`, () => {
    for (const count of ['2.5', '1e3', '10abc', '0', '-1']) {
      const stderr = runCli(command, `--count=${count}`, '--from', 'invalid');
      assert.match(stderr, /count must be a positive (?:whole number|integer)/i, `${command} --count=${count}: ${stderr}`);
    }
  });
}

test('explicit and default counts pass validation', () => {
  for (const args of [['--count', '7'], []]) {
    assert.match(runCli('tweets', ...args), /Username is required/);
  }
});
