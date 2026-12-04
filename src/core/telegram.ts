/**
 * Rule-based telegram shortener for audio transmission.
 *
 * Pipeline:
 * 1. Normalise: trim, collapse whitespace, transliterate accents, uppercase.
 * 2. Drop filler words; keep negations.
 * 3. Abbreviate common words.
 * 4. Sanitize: replace characters outside the allowed alphabet.
 * 5. Truncate at a word boundary to fit MAX_BODY.
 *
 * Pure and deterministic — no browser APIs.
 */

import { MAX_BODY } from './frame';

// ---------------------------------------------------------------------------
// Accent transliteration map (lowercase source → uppercase replacement)
// ---------------------------------------------------------------------------
const ACCENT_MAP: Record<string, string> = {
  à: 'A', á: 'A', â: 'A', ã: 'A', å: 'A',
  ä: 'AE', æ: 'AE',
  ç: 'C',
  è: 'E', é: 'E', ê: 'E', ë: 'E',
  ì: 'I', í: 'I', î: 'I', ï: 'I',
  ñ: 'N',
  ò: 'O', ó: 'O', ô: 'O', õ: 'O', ø: 'O',
  ö: 'OE', œ: 'OE',
  ù: 'U', ú: 'U', û: 'U',
  ü: 'UE',
  ý: 'Y', ÿ: 'Y',
  ß: 'SS',
};

// ---------------------------------------------------------------------------
// Filler words to drop (whole-word match, case-insensitive)
// Negations (NOT, NO, NEVER) are intentionally absent from this list.
// ---------------------------------------------------------------------------
const FILLER_WORDS = new Set([
  'PLEASE', 'THE', 'A', 'AN', 'JUST', 'REALLY', 'VERY', 'THAT',
  'I', 'THINK', 'SO', 'QUITE', 'RATHER', 'SOMEWHAT', 'BASICALLY',
  'ACTUALLY', 'LITERALLY', 'SIMPLY', 'ONLY', 'ALSO', 'TOO', 'AS',
  'OF', 'IN', 'ON', 'AT', 'TO', 'FOR', 'FROM', 'BY', 'WITH',
  'AND', 'OR', 'BUT', 'IF', 'IS', 'ARE', 'WAS', 'WERE', 'BE',
  'BEEN', 'BEING', 'HAVE', 'HAS', 'HAD', 'DO', 'DOES', 'DID',
  'WILL', 'WOULD', 'CAN', 'COULD', 'MAY', 'MIGHT', 'SHALL', 'SHOULD',
  'MY', 'YOUR', 'OUR', 'THEIR', 'HIS', 'HER', 'ITS', 'THIS', 'THESE',
  'THOSE', 'ALL', 'ANY', 'SOME', 'EACH', 'EVERY',
]);

// ---------------------------------------------------------------------------
// Abbreviation map (whole-word, uppercase source → uppercase replacement)
// ---------------------------------------------------------------------------
const ABBREV_MAP: Record<string, string> = {
  TURBINE: 'T',
  NUMBER: 'NO',
  NUMBERS: 'NOS',
  MINUTES: 'MIN',
  MINUTE: 'MIN',
  HOURS: 'H',
  HOUR: 'H',
  SECONDS: 'SEC',
  SECOND: 'SEC',
  EMERGENCY: 'SOS',
  APPROXIMATELY: 'APPROX',
  PERCENT: 'PCT',
  KILOMETERS: 'KM',
  KILOMETER: 'KM',
  METRES: 'M',
  METERS: 'M',
  METRE: 'M',
  METER: 'M',
  KILOGRAMS: 'KG',
  KILOGRAM: 'KG',
  DEGREES: 'DEG',
  DEGREE: 'DEG',
  TEMPERATURE: 'TEMP',
  MAXIMUM: 'MAX',
  MINIMUM: 'MIN',
  REGARDING: 'RE',
  REFERENCE: 'REF',
  MESSAGE: 'MSG',
  POSITION: 'POS',
  LOCATION: 'LOC',
  INFORMATION: 'INFO',
  COORDINATES: 'COORDS',
  COORDINATE: 'COORD',
  CONFIRM: 'CFM',
  CONFIRMED: 'CFM',
  RECEIVED: 'RCVD',
  TRANSMIT: 'XMIT',
  TRANSMITTING: 'XMIT',
  ATTENTION: 'ATT',
  URGENT: 'URG',
  PRIORITY: 'PRI',
  CONTINUE: 'CONT',
  CONTINUED: 'CONT',
  CANNOT: 'CANT',
  BECAUSE: 'BCZ',
  WITHOUT: 'W-O',
  WITHIN: 'W-I',
  BETWEEN: 'BTW',
};

// ---------------------------------------------------------------------------
// Allowed characters in the final telegram
// ---------------------------------------------------------------------------
const ALLOWED_RE = /[^A-Z0-9 .,?!\-]/g;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Transliterate accented characters to their ASCII equivalents. */
function transliterateAccents(text: string): string {
  return text.replace(/[^\u0000-\u007F\s]/g, (ch) => {
    const lower = ch.toLowerCase();
    return ACCENT_MAP[lower] ?? '';
  });
}

/** Remove or replace characters outside the allowed alphabet. */
export function sanitize(text: string): string {
  return text
    .toUpperCase()
    .replace(ALLOWED_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Drop filler words while keeping negations. */
function dropFillers(words: string[]): string[] {
  return words.filter((w) => !FILLER_WORDS.has(w));
}

/** Abbreviate known words. */
function abbreviate(words: string[]): string[] {
  return words.map((w) => ABBREV_MAP[w] ?? w);
}

/** Truncate token array so the joined result fits within maxLength, breaking at word boundaries. */
function truncateToFit(words: string[], maxLength: number): string[] {
  if (words.length === 0) return [];

  let result: string[] = [];
  let len = 0;

  for (const word of words) {
    // Space separator before every word except the first
    const needed = result.length === 0 ? word.length : 1 + word.length;
    if (len + needed > maxLength) break;
    result.push(word);
    len += needed;
  }

  return result;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Shorten an arbitrary string into a compact telegram body.
 *
 * The output:
 * - Contains only uppercase A–Z, 0–9, space and `. , ? ! -`
 * - Is at most MAX_BODY characters long
 * - Is idempotent: `telegram(telegram(x)) === telegram(x)`
 */
export function telegram(text: string): string {
  if (!text || text.trim() === '') return '';

  // Step 1: normalise
  let normalised = transliterateAccents(text);
  normalised = normalised.toUpperCase().trim();
  // Collapse all whitespace to single spaces
  normalised = normalised.replace(/\s+/g, ' ');

  // Step 2 & 3: tokenise on spaces, drop fillers, abbreviate
  const rawWords = normalised.split(' ');
  const processed = abbreviate(dropFillers(rawWords));

  // If all words were filler, keep the original words abbreviated (don't return empty)
  const words = processed.length > 0 ? processed : abbreviate(rawWords);

  // Step 4: sanitize each token to remove disallowed characters
  const cleanWords = words
    .map((w) => sanitize(w))
    .filter((w) => w.length > 0);

  // Step 5: truncate at word boundary
  const fitted = truncateToFit(cleanWords, MAX_BODY);
  const result = fitted.join(' ');

  return result;
}
