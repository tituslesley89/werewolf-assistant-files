import { expect, it } from 'vitest';
import { formatDate, timeAgo } from '@/domain/time';

it.each([
  [0, 'just now'], [59_999, 'just now'], [60_000, '1 min ago'], [-5000, 'just now'],
  [59 * 60_000, '59 min ago'], [60 * 60_000, '1 h 0 min ago'], [125 * 60_000, '2 h 5 min ago'],
])('describes %i ms as %s', (elapsed, text) => {
  expect(timeAgo(1000, 1000 + elapsed)).toBe(text);
});

it('formats a date with its year', () => {
  expect(formatDate(new Date(2026, 5, 15).getTime())).toContain('2026');
});
