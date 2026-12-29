/**
 * Parse the --count option value.
 *
 * Only positive whole numbers are accepted. Values that are not whole
 * numbers (e.g. "2.5", "1e3", "10abc") are rejected instead of being
 * silently truncated by parseInt.
 */
export function parseCount(value: string): number {
  if (!/^\d+$/.test(value)) {
    throw new Error('Count must be a positive whole number');
  }

  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error('Count must be a positive whole number');
  }

  return count;
}
