/**
 * Spirit board geometry: where every character sits on the board, and the
 * sequence of planchette moves that spells out a telegram.
 *
 * Pure (no DOM), so the layout can be property-tested.
 */

export const BOARD_WIDTH = 1000;
export const BOARD_HEIGHT = 640;

export interface Point {
  x: number;
  y: number;
}

export interface Glyph extends Point {
  label: string;
  /** Rotation in degrees so letters follow the arc. */
  rotate: number;
  size: number;
}

/** Where the planchette rests between words and on punctuation. */
export const REST: Point = { x: 500, y: 350 };

const ROW1 = 'ABCDEFGHIJKLM';
const ROW2 = 'NOPQRSTUVWXYZ';
const DIGITS = '1234567890';

/** Lay out a string of characters along an upward arc centred on (500, cy). */
function arc(chars: string, radius: number, cy: number, size: number): Glyph[] {
  const start = -160;
  const end = -20;
  const step = (end - start) / (chars.length - 1);
  return [...chars].map((label, i) => {
    const deg = start + step * i;
    const rad = (deg * Math.PI) / 180;
    return {
      label,
      x: 500 + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
      rotate: deg + 90,
      size,
    };
  });
}

function row(chars: string, y: number, x0: number, x1: number, size: number): Glyph[] {
  const step = (x1 - x0) / (chars.length - 1);
  return [...chars].map((label, i) => ({ label, x: x0 + step * i, y, rotate: 0, size }));
}

/** Every glyph printed on the board. */
export const GLYPHS: Glyph[] = [
  ...arc(ROW1, 400, 560, 54),
  ...arc(ROW2, 295, 560, 46),
  ...row(DIGITS, 525, 250, 750, 40),
  { label: 'YES', x: 120, y: 80, rotate: 0, size: 44 },
  { label: 'NO', x: 880, y: 80, rotate: 0, size: 44 },
  { label: 'GOODBYE', x: 500, y: 600, rotate: 0, size: 40 },
];

const BY_LABEL = new Map(GLYPHS.map((g) => [g.label, g]));

/** The board position for a single character or a board word (YES, NO, GOODBYE). */
export function target(label: string): Point | null {
  const g = BY_LABEL.get(label);
  return g ? { x: g.x, y: g.y } : null;
}

export interface Step {
  /** Text revealed below the board by this step. */
  reveal: string;
  /** Where the planchette goes; null means pause in place (a space). */
  to: Point | null;
  /** The glyph to light up, if any. */
  glyph: string | null;
}

const BOARD_WORDS = new Set(['YES', 'NO', 'GOODBYE']);

/**
 * The planchette moves that spell out `text`.
 * Whole words YES, NO and GOODBYE jump straight to their corner;
 * letters and digits go to their glyph; punctuation returns to rest;
 * spaces pause. Joining every `reveal` gives back `text` exactly.
 */
export function steps(text: string): Step[] {
  const out: Step[] = [];
  const tokens = text.split(/( )/);
  for (const token of tokens) {
    if (token === '') continue;
    if (token === ' ') {
      out.push({ reveal: ' ', to: null, glyph: null });
      continue;
    }
    if (BOARD_WORDS.has(token)) {
      out.push({ reveal: token, to: target(token), glyph: token });
      continue;
    }
    for (const ch of token) {
      const t = target(ch);
      out.push(t ? { reveal: ch, to: t, glyph: ch } : { reveal: ch, to: REST, glyph: null });
    }
  }
  return out;
}
