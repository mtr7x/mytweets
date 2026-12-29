import { test } from 'node:test';
import * as assert from 'node:assert';
import { parseCount } from '../src/count';

test('accepts valid positive whole numbers', () => {
  assert.strictEqual(parseCount('7'), 7);
  assert.strictEqual(parseCount('100'), 100);
  assert.strictEqual(parseCount('1'), 1);
});

test('rejects non-whole numbers instead of truncating', () => {
  assert.throws(() => parseCount('2.5'), /positive whole number/);
  assert.throws(() => parseCount('1e3'), /positive whole number/);
  assert.throws(() => parseCount('10abc'), /positive whole number/);
});

test('rejects zero, negatives, and empty values', () => {
  assert.throws(() => parseCount('0'), /positive whole number/);
  assert.throws(() => parseCount('-5'), /positive whole number/);
  assert.throws(() => parseCount(''), /positive whole number/);
});
