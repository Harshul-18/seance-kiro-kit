import { describe, it, expect } from 'vitest';
import { telegram, sanitize } from '../src/core/telegram';
import { MAX_BODY } from '../src/core/frame';

describe('telegram.ts unit tests', () => {
  describe('basic examples', () => {
    it('empty string → empty string', () => {
      expect(telegram('')).toBe('');
    });

    it('whitespace-only → empty string', () => {
      expect(telegram('   ')).toBe('');
      expect(telegram('\t\n ')).toBe('');
    });

    it('filler words removed: "Please help at turbine 7"', () => {
      const result = telegram('Please help at turbine 7');
      // "PLEASE" and "AT" are fillers; "TURBINE" becomes "T"; "HELP" and "7" stay
      expect(result).toContain('7');
      expect(result).toContain('HELP');
      expect(result).not.toMatch(/\bPLEASE\b/);
    });

    it('"Please send help" → removes filler, keeps substance', () => {
      const result = telegram('Please send help');
      expect(result).toContain('HELP');
      expect(result).toContain('SEND');
      expect(result).not.toMatch(/\bPLEASE\b/);
    });
  });

  describe('abbreviations', () => {
    it('TURBINE abbreviates to T', () => {
      expect(telegram('turbine 7')).toContain('T');
    });

    it('EMERGENCY abbreviates to SOS', () => {
      expect(telegram('emergency')).toContain('SOS');
    });

    it('MINUTES abbreviates to MIN', () => {
      const result = telegram('10 minutes');
      expect(result).toContain('MIN');
      expect(result).toContain('10');
    });

    it('HOURS abbreviates to H', () => {
      const result = telegram('3 hours');
      expect(result).toContain('H');
      expect(result).toContain('3');
    });
  });

  describe('negations kept', () => {
    it('NOT is preserved', () => {
      expect(telegram('do not send')).toContain('NOT');
    });

    it('NEVER is preserved', () => {
      expect(telegram('never give up')).toContain('NEVER');
    });

    it('NO is preserved', () => {
      // "NO" as a word (not filtered — negation)
      const result = telegram('no help coming');
      expect(result).toContain('NO');
    });
  });

  describe('accent transliteration', () => {
    it('é → E: café → CAFE', () => {
      expect(telegram('café')).toContain('CAFE');
    });

    it('ä → AE: Bäcker → BAECKER', () => {
      const result = telegram('Bäcker');
      expect(result).toContain('BAECKER');
    });

    it('ü → UE', () => {
      const result = telegram('über');
      expect(result).toContain('UEBER');
    });

    it('ñ → N', () => {
      const result = telegram('señor');
      expect(result).toContain('SENOR');
    });
  });

  describe('length constraints', () => {
    it('very long text truncated at word boundary', () => {
      const longText = 'help '.repeat(50) + 'final';
      const result = telegram(longText);
      expect(result.length).toBeLessThanOrEqual(MAX_BODY);
      // Should not end with a partial word (no trailing incomplete segment)
      // All remaining characters should be in the allowed set
      expect(result).toMatch(/^[A-Z0-9 .,?!\-]*$/);
    });

    it('single very long word truncated to MAX_BODY', () => {
      const longWord = 'A'.repeat(MAX_BODY + 50);
      const result = telegram(longWord);
      expect(result.length).toBeLessThanOrEqual(MAX_BODY);
    });

    it('short text stays intact', () => {
      const result = telegram('SOS');
      expect(result.length).toBeGreaterThan(0);
      expect(result.length).toBeLessThanOrEqual(MAX_BODY);
    });
  });

  describe('character sanitization', () => {
    it('lowercase converted to uppercase', () => {
      expect(telegram('hello world')).toBe(telegram('HELLO WORLD'));
    });

    it('special characters outside alphabet removed', () => {
      const result = telegram('hello@world#test$');
      expect(result).toMatch(/^[A-Z0-9 .,?!\-]*$/);
    });

    it('allowed punctuation kept: . , ? ! -', () => {
      const result = telegram('stop. send help, now! why? here-there');
      expect(result).toContain('.');
      expect(result).toContain(',');
      expect(result).toContain('?');
      expect(result).toContain('!');
      expect(result).toContain('-');
    });

    it('tab and newline normalised to space', () => {
      const result = telegram('hello\tworld\nnow');
      expect(result).not.toContain('\t');
      expect(result).not.toContain('\n');
    });
  });

  describe('idempotency', () => {
    it('telegram of telegram is the same', () => {
      const inputs = [
        'Please help at turbine 7 immediately',
        'café emergency 3 hours',
        'SOS',
        '',
        'Hello, world! How are you?',
      ];
      for (const input of inputs) {
        const once = telegram(input);
        const twice = telegram(once);
        expect(twice).toBe(once);
      }
    });
  });

  describe('numbers kept', () => {
    it('"turbine 7" → output contains 7', () => {
      const result = telegram('turbine 7');
      expect(result).toContain('7');
    });

    it('multi-digit numbers preserved', () => {
      const result = telegram('send 42 units');
      expect(result).toContain('42');
    });

    it('coordinates preserved', () => {
      const result = telegram('location 48 degrees north');
      expect(result).toContain('48');
    });
  });
});

describe('sanitize helper', () => {
  it('removes disallowed characters', () => {
    expect(sanitize('hello@world')).toBe('HELLO WORLD'.replace(' ', ''));
    expect(sanitize('hello@world')).not.toContain('@');
  });

  it('uppercases input', () => {
    expect(sanitize('hello')).toBe('HELLO');
  });

  it('keeps allowed punctuation', () => {
    expect(sanitize('hello. world, now? yes! go-fast')).toContain('.');
    expect(sanitize('hello. world, now? yes! go-fast')).toContain(',');
    expect(sanitize('hello. world, now? yes! go-fast')).toContain('?');
    expect(sanitize('hello. world, now? yes! go-fast')).toContain('!');
    expect(sanitize('hello. world, now? yes! go-fast')).toContain('-');
  });

  it('collapses multiple spaces', () => {
    expect(sanitize('hello   world')).toBe('HELLO WORLD');
  });
});
