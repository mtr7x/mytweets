/**
 * Parse a --count option value.
 *
 * Only accepts a positive whole number (e.g. "7", "100"). Anything else
 * (fractions like "2.5", scientific notation like "1e3", or trailing
 * garbage like "10abc") returns NaN so callers can reject it instead of
 * silently truncating.
 */
export function parseCount(value: string): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return NaN;
  }

  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 1) {
    return NaN;
  }

  return count;
}
