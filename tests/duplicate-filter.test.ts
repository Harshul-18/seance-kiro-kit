import { describe, test, expect } from 'vitest';
import { isDuplicate, type RecentMessage } from '../src/core/duplicate';

describe('isDuplicate', () => {
  test('returns false for empty recent list', () => {
    expect(isDuplicate('HELLO', [])).toBe(false);
  });

  test('returns true for exact match within 10 seconds', () => {
    const recent: RecentMessage[] = [
      { text: 'HELLO', time: new Date(Date.now() - 5000) }, // 5 seconds ago
    ];
    expect(isDuplicate('HELLO', recent)).toBe(true);
  });

  test('returns false for different message', () => {
    const recent: RecentMessage[] = [
      { text: 'HELLO', time: new Date(Date.now() - 5000) },
    ];
    expect(isDuplicate('GOODBYE', recent)).toBe(false);
  });

  test('returns false for same message older than 10 seconds', () => {
    const recent: RecentMessage[] = [
      { text: 'HELLO', time: new Date(Date.now() - 11000) }, // 11 seconds ago
    ];
    expect(isDuplicate('HELLO', recent)).toBe(false);
  });

  test('returns true for exact match among multiple messages', () => {
    const recent: RecentMessage[] = [
      { text: 'FIRST', time: new Date(Date.now() - 8000) },
      { text: 'SECOND', time: new Date(Date.now() - 5000) },
      { text: 'THIRD', time: new Date(Date.now() - 2000) },
    ];
    expect(isDuplicate('SECOND', recent)).toBe(true);
  });

  test('returns false when all matching messages are old', () => {
    const recent: RecentMessage[] = [
      { text: 'HELLO', time: new Date(Date.now() - 15000) },
      { text: 'HELLO', time: new Date(Date.now() - 20000) },
    ];
    expect(isDuplicate('HELLO', recent)).toBe(false);
  });

  test('handles messages at exactly 10 seconds (boundary)', () => {
    const recent: RecentMessage[] = [
      { text: 'HELLO', time: new Date(Date.now() - 10000) }, // exactly 10s
    ];
    expect(isDuplicate('HELLO', recent)).toBe(true);
  });
});
