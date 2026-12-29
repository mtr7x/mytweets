const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

function run(command, args) {
  const result = spawnSync(process.execPath, [
    '-r', 'ts-node/register/transpile-only', 'src/index.ts', command, ...args
  ], { cwd: path.resolve(__dirname, '..'), encoding: 'utf8', timeout: 5000 });
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stderr);
  return result.stderr;
}

for (const command of ['tweets', 'all']) {
  test(`${command} rejects invalid counts`, () => {
    for (const count of ['2.5', '1e3', '10abc', '0', '-1']) {
      assert.match(run(command, [`--count=${count}`]), /[Cc]ount must be a positive whole number/);
    }
  });

  test(`${command} accepts explicit and default counts`, () => {
    // Omit the username to stop after count validation, before authentication.
    for (const args of [['--count', '7'], []]) {
      assert.match(run(command, args), /Username is required/);
    }
  });
}
