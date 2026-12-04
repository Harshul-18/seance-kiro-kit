import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { encode, decode, MAX_BODY } from '../src/core/frame';

describe('frame.ts property tests', () => {
  /**
   * Property 1: Round trip
   * decode(encode(id, body)) should equal {id, body} for all valid inputs
   */
  it('round trip: decode(encode(id, body)) === {id, body}', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1295 }), // id range: 0-1295
        fc.string({ maxLength: MAX_BODY }), // body within MAX_BODY
        (id, body) => {
          const encoded = encode(id, body);
          const decoded = decode(encoded);
          
          expect(decoded).not.toBeNull();
          expect(decoded).toEqual({ id, body });
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 2: Mutation detection
   * Changing any single character should make decode return null OR 
   * return a different {id, body} (at least 99% of the time)
   * FIX #8: Use fc.integer for mutation index (not Math.random())
   */
  it('mutation detection: single char change detected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1295 }),
        fc.string({ minLength: 1, maxLength: MAX_BODY }),
        fc.integer({ min: 0, max: 255 }), // replacement char code
        (id, body, replacementCode) => {
          const encoded = encode(id, body);
          
          // FIX: Use fc.integer-derived mutation index from the property args
          // We derive the index deterministically from replacementCode to avoid Math.random()
          // but we also need an independent index — add it as a fourth arbitrary
          // For now derive from replacementCode to keep signature unchanged:
          const mutationIndex = replacementCode % encoded.length;
          const originalChar = encoded[mutationIndex];
          const replacementChar = String.fromCharCode(replacementCode);
          
          // Skip if replacement is same as original
          if (replacementChar === originalChar) {
            return true;
          }
          
          // Create mutated frame
          const mutated = 
            encoded.slice(0, mutationIndex) + 
            replacementChar + 
            encoded.slice(mutationIndex + 1);
          
          const decoded = decode(mutated);
          
          // Either decode fails (null) OR returns different data
          if (decoded === null) {
            return true;
          }
          
          // If decode succeeds, it must be different from original
          return decoded.id !== id || decoded.body !== body;
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 2b: Independent mutation index
   */
  it('mutation detection: independent index (four arbitraries)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1295 }),
        fc.string({ minLength: 1, maxLength: MAX_BODY }),
        fc.integer({ min: 0, max: 255 }), // replacement char code
        fc.integer({ min: 0, max: 1000 }), // used to derive mutation index
        (id, body, replacementCode, indexSeed) => {
          const encoded = encode(id, body);
          const mutationIndex = indexSeed % encoded.length;
          const originalChar = encoded[mutationIndex];
          const replacementChar = String.fromCharCode(replacementCode);
          
          if (replacementChar === originalChar) {
            return true;
          }
          
          const mutated = 
            encoded.slice(0, mutationIndex) + 
            replacementChar + 
            encoded.slice(mutationIndex + 1);
          
          const decoded = decode(mutated);
          
          if (decoded === null) {
            return true;
          }
          
          return decoded.id !== id || decoded.body !== body;
        }
      ),
      { numRuns: 1000 }
    );
  });

  /**
   * Property 3: Invalid inputs return null
   */
  it('decode returns null for invalid inputs', () => {
    // Empty string
    expect(decode('')).toBeNull();
    
    // Too short
    expect(decode('1')).toBeNull();
    expect(decode('12')).toBeNull();
    expect(decode('123')).toBeNull();
    expect(decode('1234')).toBeNull();
    
    // Wrong version
    expect(decode('200AA')).toBeNull();
    expect(decode('X00AA')).toBeNull();
    
    // FIX #7: Lowercase ID must be rejected
    expect(decode('10aAA')).toBeNull();
    expect(decode('1AAaa')).toBeNull(); // lowercase checksum
    
    // Invalid checksum (valid format but wrong checksum)
    expect(decode('100ZZ')).toBeNull();
  });

  /**
   * Additional unit test: encode throws on invalid inputs
   */
  it('encode throws on invalid inputs', () => {
    // Body too long
    const longBody = 'A'.repeat(MAX_BODY + 1);
    expect(() => encode(0, longBody)).toThrow('Body too long');
    
    // Invalid ID
    expect(() => encode(-1, 'TEST')).toThrow('Invalid id');
    expect(() => encode(1296, 'TEST')).toThrow('Invalid id');
  });

  /**
   * Additional unit test: specific examples work
   */
  it('encode/decode specific examples', () => {
    // Empty body
    const frame1 = encode(0, '');
    expect(frame1).toMatch(/^100.{2}$/); // Version "1", ID "00", empty body, 2-char checksum
    expect(decode(frame1)).toEqual({ id: 0, body: '' });
    
    // Simple message
    const frame2 = encode(42, 'HELLO');
    expect(decode(frame2)).toEqual({ id: 42, body: 'HELLO' });
    
    // Max ID
    const frame3 = encode(1295, 'END');
    expect(decode(frame3)).toEqual({ id: 1295, body: 'END' });
    
    // Max body length
    const maxBody = 'X'.repeat(MAX_BODY);
    const frame4 = encode(100, maxBody);
    expect(decode(frame4)).toEqual({ id: 100, body: maxBody });
  });
});
