import { useState, useRef, useCallback } from 'react';
import './App.css';
import { Composer } from './ui/Composer';
import { Log, type LogEntry } from './ui/Log';
import { Board, type BoardMessage } from './ui/Board';
import { OracleCard } from './ui/OracleCard';
import { encode, decode, MAX_BODY } from './core/frame';
import { isDuplicate, type RecentMessage } from './core/duplicate';
import * as modem from './audio/modem';
import * as bell from './audio/bell';
import * as voice from './speech/voice';

type Status = 'silent' | 'listening' | 'speaking';

const STATUS_LABEL: Record<Status, string> = {
  silent: 'Silent',
  listening: 'Listening…',
  speaking: 'Speaking to the other side…',
};

function App() {
  const [status, setStatus] = useState<Status>('silent');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [circleOpen, setCircleOpen] = useState(false);
  const [level, setLevel] = useState(0);
  const [unclear, setUnclear] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [boardMessage, setBoardMessage] = useState<BoardMessage | null>(null);
  const [muted, setMuted] = useState(false);
  const [oracleAwake, setOracleAwake] = useState(false);

  const msgId = useRef(Math.floor(Math.random() * 1296));
  const boardKey = useRef(0);
  const recent = useRef<RecentMessage[]>([]);
  const circleOpenRef = useRef(false);
  const mutedRef = useRef(false);

  /** Everything that needs a user gesture to make sound later. */
  const prepareAudio = useCallback(async () => {
    bell.prime();
    voice.unlock();
    await modem.init();
  }, []);

  const handleLevel = useCallback((l: number) => setLevel(Math.min(l * 8, 1)), []);

  const handleMessage = useCallback((raw: string) => {
    const decoded = decode(raw);
    if (!decoded) {
      setUnclear(true);
      window.setTimeout(() => setUnclear(false), 4000);
      return;
    }
    const { body } = decoded;
    if (isDuplicate(body, recent.current)) return;
    const now = new Date();
    recent.current = [...recent.current.filter((m) => now.getTime() - m.time.getTime() <= 10_000), { text: body, time: now }];

    bell.ring();
    setBoardMessage({ key: ++boardKey.current, text: body });
    setLog((prev) => [...prev, { text: body, direction: 'received', time: now }]);
  }, []);

  const handleRevealed = useCallback((text: string) => {
    if (!mutedRef.current) void voice.speak(text);
  }, []);

  const handleMicError = useCallback((error: string) => {
    setMicError(error);
    circleOpenRef.current = false;
    setCircleOpen(false);
    setStatus('silent');
  }, []);

  const openCircle = useCallback(async () => {
    setMicError(null);
    try {
      await prepareAudio();
      circleOpenRef.current = true;
      setCircleOpen(true);
      setStatus('listening');
      modem.listen({ onMessage: handleMessage, onLevel: handleLevel, onError: handleMicError });
    } catch (err) {
      handleMicError(`The spirits cannot hear you: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [prepareAudio, handleMessage, handleLevel, handleMicError]);

  const closeCircle = useCallback(() => {
    modem.stop();
    circleOpenRef.current = false;
    setCircleOpen(false);
    setStatus('silent');
    setLevel(0);
  }, []);

  const summon = useCallback(
    async (body: string): Promise<boolean> => {
      if (body.length === 0 || body.length > MAX_BODY) return false;
      try {
        await prepareAudio();
        msgId.current = (msgId.current + 1) % 1296;
        setStatus('speaking');
        await modem.send(encode(msgId.current, body));
        setLog((prev) => [...prev, { text: body, direction: 'sent', time: new Date() }]);
        return true;
      } catch (err) {
        setMicError(`The spirits would not speak: ${err instanceof Error ? err.message : String(err)}`);
        return false;
      } finally {
        setStatus(circleOpenRef.current ? 'listening' : 'silent');
      }
    },
    [prepareAudio],
  );

  const toggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    if (next) voice.silence();
  };

  return (
    <main className="seance-root">
      <div className="candle-glow" aria-hidden="true" />

      <header className="seance-header">
        <h1 className="seance-title">SÉANCE</h1>
        <p className="seance-subtitle">talk through the dead zone</p>
        <div className={`status-badge status--${status}`} role="status" aria-live="polite">
          <span className="status-sigil" aria-hidden="true" />
          {STATUS_LABEL[status]}
        </div>
      </header>

      <Board message={boardMessage} onRevealed={handleRevealed} />

      {unclear && (
        <div className="spirits-unclear" role="alert">
          The spirits are unclear. Ask them to repeat.
        </div>
      )}
      {micError && (
        <div className="mic-error" role="alert">
          {micError}
        </div>
      )}

      <section className="circle-section" aria-label="Listening circle">
        <button
          className={`btn-circle ${circleOpen ? 'btn-circle--open' : ''}`}
          onClick={circleOpen ? closeCircle : openCircle}
          disabled={status === 'speaking'}
        >
          {circleOpen ? 'Close the circle' : 'Open the circle'}
        </button>

        <div className={`candle ${circleOpen ? 'candle--lit' : ''}`} aria-label={`Sound level ${Math.round(level * 100)}%`} role="meter" aria-valuenow={Math.round(level * 100)} aria-valuemin={0} aria-valuemax={100}>
          <svg viewBox="0 0 40 90" aria-hidden="true">
            <g className="candle-flame" style={{ transform: `scale(${circleOpen ? 0.55 + level * 1.1 : 0.0001})` }}>
              <path d="M20 4 C 30 22 32 34 20 46 C 8 34 10 22 20 4 Z" className="candle-flame__outer" />
              <path d="M20 22 C 25 31 25 38 20 44 C 15 38 15 31 20 22 Z" className="candle-flame__inner" />
            </g>
            <line x1="20" y1="46" x2="20" y2="52" className="candle-wick" />
            <rect x="11" y="52" width="18" height="36" rx="2" className="candle-wax" />
          </svg>
        </div>

        <button className="btn-mute" onClick={toggleMute} aria-pressed={muted}>
          {muted ? '🔇 Voice off' : '🔊 Voice on'}
        </button>
      </section>

      <Composer onSummon={summon} disabled={status === 'speaking'} oracleAwake={oracleAwake} />

      <OracleCard awake={oracleAwake} onAwake={() => setOracleAwake(true)} />

      <Log entries={log} />

      <details className="how-to-test" open>
        <summary>🕯 How to test</summary>
        <ul>
          <li>
            Open this link on <strong>two devices</strong> (a phone and a laptop work well), or in <strong>two browser
            tabs</strong> on one laptop with the speakers on.
          </li>
          <li>
            On one, tap <strong>Open the circle</strong> and allow the microphone.
          </li>
          <li>
            On the other, type a message and tap <strong>Summon</strong>. Keep the devices within a metre, volume up.
          </li>
          <li>The board spells the message out and a voice reads it aloud.</li>
          <li>
            After the first visit it works with <strong>no internet at all</strong>: try airplane mode.
          </li>
        </ul>
      </details>

      <footer>
        <p>
          Sound modem by{' '}
          <a href="https://github.com/ggerganov/ggwave" target="_blank" rel="noopener noreferrer">
            ggwave
          </a>{' '}
          · oracle by{' '}
          <a href="https://github.com/mlc-ai/web-llm" target="_blank" rel="noopener noreferrer">
            WebLLM
          </a>{' '}
          · no servers, no accounts.
        </p>
      </footer>
    </main>
  );
}

export default App;
