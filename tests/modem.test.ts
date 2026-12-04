/**
 * Tests for audio/modem.ts
 * 
 * Note: Full modem functionality requires browser APIs (AudioContext, getUserMedia)
 * which are not available in the Node.js test environment. These tests verify
 * the module structure and basic exports.
 */

import { describe, it, expect } from 'vitest';
import { isAvailable, MAX_PAYLOAD } from '../src/audio/modem';

describe('modem', () => {
  it('exports MAX_PAYLOAD as 140', () => {
    expect(MAX_PAYLOAD).toBe(140);
  });

  it('isAvailable returns a boolean', () => {
    const available = isAvailable();
    expect(typeof available).toBe('boolean');
    // In Node.js environment, this will be false
    expect(available).toBe(false);
  });
});
