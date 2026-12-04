/**
 * Validation for telegrams written by the oracle (the in-browser language model).
 * A model can ramble, invent facts or drop numbers, so its output is only
 * accepted when it passes the same rules as the rule-based scribe (R3.3, R3.5).
 */

import { sanitize } from './telegram';
import { MAX_BODY } from './frame';

/** Every run of digits in the text, e.g. "turbine 7 at 18:30" → ["7", "18", "30"]. */
export function numbersIn(text: string): string[] {
  return text.match(/\d+/g) ?? [];
}

/**
 * Clean up a model reply and check it. Returns the telegram, or null when the
 * reply must be thrown away in favour of the rule-based telegram.
 */
export function validateOracle(original: string, reply: string): string | null {
  // Models like to wrap answers: take the first non-empty line, drop a label and quotes.
  const firstLine = reply
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!firstLine) return null;

  const unwrapped = firstLine
    .replace(/^(telegram|answer|output)\s*:\s*/i, '')
    .replace(/^["'`]+|["'`]+$/g, '');

  const clean = sanitize(unwrapped);
  if (clean.length === 0 || clean.length > MAX_BODY) return null;

  // Every number in the original must survive as its own run of digits.
  const kept = new Set(numbersIn(clean));
  if (!numbersIn(original).every((n) => kept.has(n))) return null;
  return clean;
}
