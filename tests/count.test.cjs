const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

function runCli(...args) {
  const result = spawnSync(process.execPath, ['-r', 'ts-node/register/transpile-only', 'src/index.ts', ...args], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.ifError(result.error);
  return result;
}

test('rejects invalid counts before export', () => {
  for (const [command, count] of [
    ['tweets', '2.5'], ['replies', '1e3'], ['bookmarks', '10abc'],
    ['all', '2.5'], ['tweets', '0'], ['all', '-1'],
  ]) {
    const { status, stderr } = runCli(command, `--count=${count}`);
    assert.equal(status, 1);
    assert.match(stderr, /positive whole number/, `${command} --count=${count}`);
  }
});

test('accepts explicit and default counts and proceeds to username validation', () => {
  for (const args of [['--count', '7'], []]) {
    const { status, stderr } = runCli('tweets', ...args);
    assert.equal(status, 1);
    assert.match(stderr, /Username is required/);
  }
});
