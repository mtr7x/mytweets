import { test } from 'node:test';
import * as assert from 'node:assert';
import { parseCount } from '../src/count';

test('accepts positive whole numbers', () => {
  assert.strictEqual(parseCount('7'), 7);
  assert.strictEqual(parseCount('100'), 100);
  assert.strictEqual(parseCount('1'), 1);
});

test('rejects fractions', () => {
  assert.ok(Number.isNaN(parseCount('2.5')));
});

test('rejects scientific notation', () => {
  assert.ok(Number.isNaN(parseCount('1e3')));
});

test('rejects trailing garbage', () => {
  assert.ok(Number.isNaN(parseCount('10abc')));
});

test('rejects zero, negatives, and empty values', () => {
  assert.ok(Number.isNaN(parseCount('0')));
  assert.ok(Number.isNaN(parseCount('-5')));
  assert.ok(Number.isNaN(parseCount('')));
});
