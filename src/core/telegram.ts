/**
 * Rule-based telegram shortener for audio transmission.
 *
 * Pipeline:
 * 1. Normalise: trim, collapse whitespace, transliterate accents, uppercase.
 * 2. Drop filler words; keep negations.
 * 3. Abbreviate common words.
 * 3b. Merge single-letter abbreviations with adjacent digits ("T 7" → "T7").
 * 4. Sanitize each token to remove disallowed characters.
 * 5. Strip tokens that are purely punctuation (no alphanumerics) — idempotent.
 * 6. If still empty after filtering, return empty string.
 * 7. Truncate at a word boundary to fit MAX_BODY.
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

// A token is "purely punctuation" (no alphanumerics) — strip these for idempotency
const HAS_ALNUM_RE = /[A-Z0-9]/;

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

/**
 * Merge single-letter abbreviations with immediately following pure-digit token.
 * "T 7" → "T7", "H 30" → "H30".
 * This is idempotent: "T7" is a single token with no space to split on.
 */
function mergeAbbrevWithDigits(words: string[]): string[] {
  const result: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    const next = words[i + 1];
    // Single uppercase letter followed by a digit token (which may carry trailing
    // punctuation, e.g. "7,") → merge, so "TURBINE 7, NEED" becomes "T7, NEED".
    if (/^[A-Z]$/.test(word) && next !== undefined && /^\d+[.,?!]*$/.test(next)) {
      result.push(word + next);
      i++; // consume next
    } else {
      result.push(word);
    }
  }
  return result;
}

/** Truncate token array so the joined result fits within maxLength, breaking at word boundaries. */
function truncateToFit(words: string[], maxLength: number): string[] {
  if (words.length === 0) return [];

  const result: string[] = [];
  let len = 0;

  for (const word of words) {
    const needed = result.length === 0 ? word.length : 1 + word.length;
    if (len + needed > maxLength) break;
    result.push(word);
    len += needed;
  }

  return result;
}

// ---------------------------------------------------------------------------
// Core processing — extracted so it can be called on the already-normalised
// output of a previous pass to verify idempotency.
// ---------------------------------------------------------------------------
function processWords(rawWords: string[]): string[] {
  // Drop fillers, abbreviate
  const afterDrop = dropFillers(rawWords);

  // If ALL words were fillers, preserve the most meaningful non-empty abbreviation
  // rather than falling back to raw (the raw fallback re-introduces fillers).
  // We pick the first word that has an alphanumeric character, abbreviated if possible.
  const words: string[] =
    afterDrop.length > 0
      ? abbreviate(afterDrop)
      : (() => {
          // Fallback: abbreviate all, then drop fillers again
          const abbrevAll = abbreviate(rawWords);
          const nonFiller = dropFillers(abbrevAll);
          if (nonFiller.length > 0) return nonFiller;
          // Last resort: all words are fillers even after abbreviation — return empty.
          // Returning a filler word here would break idempotency (second pass drops it).
          return [];
        })();


  // Sanitize each token
  const clean = words
    .map((w) => sanitize(w))
    .filter((w) => w.length > 0);

  // After sanitizing, some tokens like "I{" become "I" — which is a filler.
  // Drop fillers AGAIN to ensure idempotency.
  const afterSanitize = dropFillers(clean);

  // Merge single-letter abbreviations with adjacent digits AFTER sanitize.
  // This ensures idempotency: "B{ 0" → sanitize → ["B","0"] → merge → "B0".
  const merged = mergeAbbrevWithDigits(afterSanitize);
  // Strip tokens that are purely punctuation (no alphanumeric chars)
  // This is the key idempotent fix: punctuation-only tokens like "," or "."
  // that survive the first pass would cause filler-adjacent tokens to behave
  // differently on the second pass.
  const withAlnum = merged.filter((w) => HAS_ALNUM_RE.test(w));

  return withAlnum;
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

  // Step 1: normalise — transliterate accents, uppercase, collapse whitespace
  let normalised = transliterateAccents(text);
  normalised = normalised.toUpperCase().trim().replace(/\s+/g, ' ');

  // Step 2–5: tokenise and process
  const rawWords = normalised.split(' ');
  const processed = processWords(rawWords);

  if (processed.length === 0) return '';

  // Step 7: truncate at word boundary
  const fitted = truncateToFit(processed, MAX_BODY);
  return fitted.join(' ');
}
