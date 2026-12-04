import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { target, steps, GLYPHS, BOARD_WIDTH, BOARD_HEIGHT } from '../src/core/board';
import { telegram } from '../src/core/telegram';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

describe('board.ts', () => {
  it('every letter and digit has a target inside the board', () => {
    for (const ch of ALPHABET) {
      const t = target(ch);
      expect(t, ch).not.toBeNull();
      expect(t!.x).toBeGreaterThan(0);
      expect(t!.x).toBeLessThan(BOARD_WIDTH);
      expect(t!.y).toBeGreaterThan(0);
      expect(t!.y).toBeLessThan(BOARD_HEIGHT);
    }
  });

  it('no two glyphs sit on top of each other', () => {
    for (let i = 0; i < GLYPHS.length; i++) {
      for (let j = i + 1; j < GLYPHS.length; j++) {
        const a = GLYPHS[i]!;
        const b = GLYPHS[j]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.label} vs ${b.label}`).toBeGreaterThan(40);
      }
    }
  });

  it('property: the revealed text of the steps rebuilds the telegram exactly', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (raw) => {
        const t = telegram(raw);
        expect(steps(t).map((s) => s.reveal).join('')).toBe(t);
      }),
      { numRuns: 500 },
    );
  });

  it('property: every non-space step of a telegram has somewhere to go', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (raw) => {
        for (const s of steps(telegram(raw))) {
          if (s.reveal !== ' ') expect(s.to).not.toBeNull();
        }
      }),
      { numRuns: 500 },
    );
  });

  it('board words jump to their corner in one step', () => {
    expect(steps('YES').length).toBe(1);
    expect(steps('GOODBYE')[0]!.glyph).toBe('GOODBYE');
    expect(steps('NOT').length).toBe(3);
  });
});
