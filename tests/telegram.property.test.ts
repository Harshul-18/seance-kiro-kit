import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { telegram, sanitize } from '../src/core/telegram';
import { MAX_BODY } from '../src/core/frame';

describe('telegram.ts property tests', () => {
  /**
   * Property 1: Alphabet constraint
   * For ANY input string, telegram(x) only contains uppercase A–Z, 0–9, space and `. , ? ! -`
   */
  it('alphabet: output only contains allowed characters', () => {
    fc.assert(
      fc.property(
        fc.string(), // any unicode string
        (input) => {
          const result = telegram(input);
          // Check every character is in the allowed set
          const allowedRe = /^[A-Z0-9 .,?!\-]*$/;
          expect(result).toMatch(allowedRe);
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 2: Length constraint
   * For ANY input string, telegram(x).length <= MAX_BODY
   */
  it('length: output fits within MAX_BODY', () => {
    fc.assert(
      fc.property(
        fc.string(), // any unicode string
        (input) => {
          const result = telegram(input);
          expect(result.length).toBeLessThanOrEqual(MAX_BODY);
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 3: Idempotent
   * telegram(telegram(x)) === telegram(x) for all x
   */
  it('idempotent: telegram(telegram(x)) === telegram(x)', () => {
    fc.assert(
      fc.property(
        fc.string(),
        (input) => {
          const once = telegram(input);
          const twice = telegram(once);
          expect(twice).toBe(once);
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 4: Numbers kept
   * Every number sequence in the original that fits within the length limit
   * appears in telegram(x).
   *
   * Strategy: generate strings with embedded number sequences, check they appear in output.
   */
  it('numbers kept: number sequences from input appear in output', () => {
    fc.assert(
      fc.property(
        // Generate a string with a number embedded in words
        fc.tuple(
          fc.constantFrom('turbine', 'help', 'emergency', 'location', 'please send', 'at'),
          fc.integer({ min: 0, max: 9999 }),
          fc.constantFrom('', ' now', ' urgent', ' meters', ' degrees')
        ).map(([prefix, num, suffix]) => `${prefix} ${num}${suffix}`),
        (input) => {
          const result = telegram(input);
          
          // Extract all number sequences from the input
          const inputNumbers = input.match(/\d+/g) || [];
          
          // For each number in the input, it should appear in the result
          // (unless the entire result is too short to fit anything)
          if (result.length > 0 && inputNumbers.length > 0) {
            // At least one number should be preserved
            const outputNumbers = result.match(/\d+/g) || [];
            const foundCount = inputNumbers.filter(num => 
              outputNumbers.includes(num)
            ).length;
            
            // If input has numbers and result is non-empty, we expect at least some numbers
            // This is a weaker property: we check that if numbers fit, they appear
            if (result.length >= inputNumbers[0].length) {
              expect(foundCount).toBeGreaterThan(0);
            }
          }
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 5: Numbers preserved more strictly
   * For inputs with a single number that fits in MAX_BODY, that number must appear in output
   */
  it('numbers preserved: single number in short input appears in output', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 999 }),
        fc.constantFrom('turbine', 'help', 'at', 'emergency', 'location'),
        (num, word) => {
          const input = `${word} ${num}`;
          const result = telegram(input);
          
          // The number should appear in the result (may be merged into e.g. "T7")
          expect(result).toContain(String(num));
        }
      ),
      { numRuns: 500 }
    );
  });

  /**
   * Additional test: sanitize helper
   * Verify that sanitize enforces alphabet rules
   */
  it('sanitize: enforces alphabet on any input', () => {
    fc.assert(
      fc.property(
        fc.string(),
        (input) => {
          const result = sanitize(input);
          const allowedRe = /^[A-Z0-9 .,?!\-]*$/;
          expect(result).toMatch(allowedRe);
        }
      ),
      { numRuns: 500 }
    );
  });
});
