const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { test } = require('node:test');

function run(command, ...args) {
  // A deliberately invalid date stops accepted counts before authentication.
  const result = spawnSync(process.execPath, [
    '-r', 'ts-node/register/transpile-only', 'src/index.ts', command,
    '--username', 'example', '--from', 'invalid', ...args
  ], { cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  return result.stderr;
}

for (const [command, count] of [
  ['tweets', '2.5'], ['replies', '1e3'], ['bookmarks', '10abc'],
  ['all', '2.5'], ['tweets', '0'], ['all', '-1']
]) {
  test(`${command} rejects --count ${count}`, () => {
    assert.match(run(command, '--count', count), /positive whole number/i);
  });
}

test('accepts an explicit count of 7 and the default count', () => {
  assert.match(run('tweets', '--count', '7'), /Invalid from date/);
  assert.match(run('all'), /Invalid from date/);
});
