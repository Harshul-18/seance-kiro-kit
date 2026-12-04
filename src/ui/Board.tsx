import { useEffect, useRef, useState } from 'react';
import { BOARD_HEIGHT, BOARD_WIDTH, GLYPHS, REST, steps, type Point } from '../core/board';

export interface BoardMessage {
  /** Changes for every new message, so the same text can be spelled twice. */
  key: number;
  text: string;
}

interface BoardProps {
  message: BoardMessage | null;
  /** Called once the whole message is revealed (animated or skipped). */
  onRevealed: (text: string) => void;
}

const CHAR_MS = 260;
const SPACE_MS = 380;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Board({ message, onRevealed }: BoardProps) {
  const [pos, setPos] = useState<Point>(REST);
  const [lit, setLit] = useState<string | null>(null);
  const [revealed, setRevealed] = useState('');
  const [spelling, setSpelling] = useState(false);
  const timers = useRef<number[]>([]);
  const onRevealedRef = useRef(onRevealed);
  onRevealedRef.current = onRevealed;

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const finish = (text: string) => {
    clearTimers();
    setRevealed(text);
    setLit(null);
    setPos(REST);
    setSpelling(false);
    onRevealedRef.current(text);
  };

  useEffect(() => {
    if (!message) return;
    clearTimers();
    const text = message.text;

    if (prefersReducedMotion()) {
      finish(text);
      return;
    }

    setRevealed('');
    setSpelling(true);
    let t = 300;
    let shown = '';
    for (const step of steps(text)) {
      const at = t;
      const next = shown + step.reveal;
      shown = next;
      timers.current.push(
        window.setTimeout(() => {
          if (step.to) setPos(step.to);
          setLit(step.glyph);
          setRevealed(next);
        }, at),
      );
      t += step.reveal === ' ' ? SPACE_MS : CHAR_MS + (step.reveal.length > 1 ? 200 : 0);
    }
    timers.current.push(window.setTimeout(() => finish(text), t + 400));
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message?.key]);

  return (
    <section className="board-section" aria-labelledby="board-heading">
      <h2 id="board-heading" className="visually-hidden">
        Spirit board
      </h2>
      <div className={`board ${spelling ? 'board--spelling' : ''}`}>
        <svg
          viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
          className="board-svg"
          role="img"
          aria-label={revealed ? `The spirits spell: ${revealed}` : 'A spirit board, waiting'}
        >
          <defs>
            <radialGradient id="wood" cx="50%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#3a2a18" />
              <stop offset="70%" stopColor="#24180d" />
              <stop offset="100%" stopColor="#140d06" />
            </radialGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="6" y="6" width={BOARD_WIDTH - 12} height={BOARD_HEIGHT - 12} rx="48" fill="url(#wood)" />
          <rect
            x="22"
            y="22"
            width={BOARD_WIDTH - 44}
            height={BOARD_HEIGHT - 44}
            rx="36"
            fill="none"
            className="board-border"
          />

          {/* Sun and moon, the traditional corner marks */}
          <g className="board-ornament" transform="translate(120 160)">
            <circle r="26" />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="0" y1="-34" x2="0" y2="-44" transform={`rotate(${i * 30})`} />
            ))}
          </g>
          <g className="board-ornament" transform="translate(880 160)">
            <path d="M 8 -28 A 30 30 0 1 0 8 28 A 22 22 0 1 1 8 -28 Z" />
          </g>

          {GLYPHS.map((g) => (
            <text
              key={g.label}
              x={g.x}
              y={g.y}
              fontSize={g.size}
              transform={g.rotate ? `rotate(${g.rotate} ${g.x} ${g.y})` : undefined}
              className={`board-glyph ${lit === g.label ? 'board-glyph--lit' : ''}`}
              filter={lit === g.label ? 'url(#glow)' : undefined}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {g.label}
            </text>
          ))}

          {/* The planchette: its lens is centred on the current target */}
          <g className="planchette" style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(0.82)` }}>
            <path
              className="planchette-body"
              d="M 0 -78 C 52 -78 82 -20 70 30 C 60 70 26 92 0 104 C -26 92 -60 70 -70 30 C -82 -20 -52 -78 0 -78 Z"
              transform="translate(0 30)"
            />
            <circle r="30" className="planchette-lens" />
            <circle r="30" className="planchette-rim" />
          </g>
        </svg>
      </div>

      <div className="board-reveal" aria-live="polite">
        <p className="board-reveal__text">{revealed || ' '}</p>
        {spelling && message && (
          <button className="btn-skip" onClick={() => finish(message.text)}>
            Skip
          </button>
        )}
      </div>
    </section>
  );
}
