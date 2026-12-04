import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { validateOracle } from '../src/core/oracleCheck';
import { MAX_BODY } from '../src/core/frame';
import { telegram } from '../src/core/telegram';

const original = "Tell the base we're stuck at turbine 7, need help before dark";

describe('validateOracle', () => {
  it('accepts a good telegram', () => {
    expect(validateOracle(original, 'STUCK AT T7. SEND HELP BEFORE DUSK.')).toBe(
      'STUCK AT T7. SEND HELP BEFORE DUSK.',
    );
  });

  it('cleans up labels, quotes and lowercase', () => {
    expect(validateOracle(original, 'Telegram: "stuck at t7, help before dark"')).toBe(
      'STUCK AT T7, HELP BEFORE DARK',
    );
  });

  it('takes only the first line', () => {
    expect(validateOracle(original, '\nSTUCK T7 HELP\nThis telegram keeps the turbine number.')).toBe(
      'STUCK T7 HELP',
    );
  });

  it('rejects a telegram that drops or changes a number', () => {
    expect(validateOracle(original, 'STUCK AT TURBINE. SEND HELP.')).toBeNull();
    expect(validateOracle(original, 'STUCK AT T17. SEND HELP.')).toBeNull();
  });

  it('rejects empty and over-long replies', () => {
    expect(validateOracle(original, '   ')).toBeNull();
    expect(validateOracle('hi', 'A'.repeat(MAX_BODY + 1))).toBeNull();
  });

  it('property: anything accepted fits the alphabet and length rules', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (orig, reply) => {
        const out = validateOracle(orig, reply);
        if (out !== null) {
          expect(out).toMatch(/^[A-Z0-9 .,?!-]+$/);
          expect(out.length).toBeLessThanOrEqual(MAX_BODY);
        }
      }),
      { numRuns: 1000 },
    );
  });
});

describe('telegram: turbine numbers', () => {
  it('merges "turbine 7," into "T7,"', () => {
    expect(telegram('Stuck at turbine 7, need help before dark')).toBe('STUCK T7, NEED HELP BEFORE DARK');
  });
});
