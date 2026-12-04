import { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';
import { Composer } from './ui/Composer';
import { Log } from './ui/Log';
import { encode, decode, MAX_BODY } from './core/frame';
import * as modem from './audio/modem';
import { isDuplicate, type RecentMessage } from './core/duplicate';

type Status = 'silent' | 'listening' | 'speaking';

interface LogEntry {
  text: string;
  direction: 'sent' | 'received';
  time: Date;
}

function App() {
  const [status, setStatus] = useState<Status>('silent');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [circleOpen, setCircleOpen] = useState(false);
  const [level, setLevel] = useState(0);
  const [spiritsUncluar, setSpiritsUnclear] = useState(false);
  const [lastReceivedText, setLastReceivedText] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const msgIdRef = useRef(0);
  const modemInitialised = useRef(false);
  const recentMessages = useRef<RecentMessage[]>([]);
  const circleOpenRef = useRef(circleOpen); // FIX #6: Track circleOpen in a ref

  // FIX #6: Keep ref in sync with state
  useEffect(() => {
    circleOpenRef.current = circleOpen;
  }, [circleOpen]);

  // Ensure modem is initialized (call once after user gesture)
  const ensureModem = useCallback(async () => {
    if (!modemInitialised.current) {
      await modem.init();
      modemInitialised.current = true;
    }
  }, []);

  // Keep the recent message list pruned
  function addToRecent(text: string) {
    const now = new Date();
    recentMessages.current = [
      ...recentMessages.current.filter(
        (m) => now.getTime() - m.time.getTime() <= 10_000
      ),
      { text, time: now },
    ];
  }

  const handleLevel = useCallback((l: number) => {
    // Amplify slightly for a nicer visual (clamp to 0-1)
    setLevel(Math.min(l * 8, 1));
  }, []);

  const handleMessage = useCallback((raw: string) => {
    const decoded = decode(raw);
    if (!decoded) {
      // Checksum fail
      setSpiritsUnclear(true);
      setTimeout(() => setSpiritsUnclear(false), 4000);
      return;
    }

    const { body } = decoded;

    // Duplicate filter: ignore if same body seen in last 10 s
    if (isDuplicate(body, recentMessages.current)) {
      return;
    }
    addToRecent(body);

    setLastReceivedText(body);
    setTimeout(() => setLastReceivedText(null), 8000);

    setLog((prev) => [...prev, { text: body, direction: 'received', time: new Date() }]);
  }, []);

  const handleError = useCallback((error: string) => {
    setMicError(error);
    setTimeout(() => setMicError(null), 6000);
  }, []);

  const handleOpenCircle = useCallback(async () => {
    try {
      setMicError(null);
      await ensureModem();
      setCircleOpen(true);
      setStatus('listening');
      modem.listen({ onMessage: handleMessage, onLevel: handleLevel, onError: handleError });
    } catch (err) {
      console.error('Failed to open circle:', err);
      setMicError('Failed to access microphone');
    }
  }, [ensureModem, handleMessage, handleLevel, handleError]);

  const handleCloseCircle = useCallback(() => {
    modem.stop();
    setCircleOpen(false);
    setStatus('silent');
    setLevel(0);
  }, []);

  const handleSummon = useCallback(
    async (telegramText: string) => {
      if (telegramText.length > MAX_BODY) {
        // Should not reach here (Composer blocks it), but guard anyway
        return;
      }

      try {
        await ensureModem();
        const id = msgIdRef.current;
        msgIdRef.current = (msgIdRef.current + 1) % 1296;

        const frame = encode(id, telegramText);

        setStatus('speaking');
        await modem.send(frame);

        setLog((prev) => [
          ...prev,
          { text: telegramText, direction: 'sent', time: new Date() },
        ]);
      } catch (err) {
        console.error('Summon failed:', err);
      } finally {
        // FIX #6: Use ref to get current circleOpen state (not stale closure)
        setStatus(circleOpenRef.current ? 'listening' : 'silent');
      }
    },
    [ensureModem]
  );

  const statusLabel = {
    silent: 'Silent',
    listening: 'Listening…',
    speaking: 'Speaking to the other side…',
  }[status];

  const statusClass = {
    silent: 'status--silent',
    listening: 'status--listening',
    speaking: 'status--speaking',
  }[status];

  // Candle meter height: 10% base + up to 90% from level
  const candleHeight = `${10 + level * 90}%`;

  return (
    <main className="seance-root">
      <div className="candle-glow" aria-hidden="true" />

      {/* Header */}
      <header>
        <h1 className="seance-title">SÉANCE</h1>
        <p className="seance-subtitle">talk through the dead zone</p>
        <div className={`status-badge ${statusClass}`} role="status" aria-live="polite">
          {statusLabel}
        </div>
      </header>

      {/* Microphone error */}
      {micError && (
        <div className="mic-error" role="alert" aria-live="assertive">
          {micError}
        </div>
      )}

      {/* Received text banner */}
      {lastReceivedText && (
        <div className="received-banner" role="alert" aria-live="assertive">
          <span className="received-banner__label">Received</span>
          <span className="received-banner__text">{lastReceivedText}</span>
        </div>
      )}

      {/* Spirits unclear message */}
      {spiritsUncluar && (
        <div className="spirits-unclear" role="alert" aria-live="polite">
          The spirits are unclear. Ask them to repeat.
        </div>
      )}

      {/* Composer */}
      <Composer
        onSummon={handleSummon}
        disabled={status === 'speaking'}
      />

      {/* Circle controls */}
      <section className="circle-section" aria-labelledby="circle-heading">
        <h2 id="circle-heading" className="visually-hidden">
          Listening Circle
        </h2>

        <button
          className={`btn-circle ${circleOpen ? 'btn-circle--open' : ''}`}
          onClick={circleOpen ? handleCloseCircle : handleOpenCircle}
          disabled={status === 'speaking'}
        >
          {circleOpen ? 'Close the circle' : 'Open the circle'}
        </button>

        {circleOpen && (
          <div className="candle-meter" aria-label={`Audio level: ${Math.round(level * 100)}%`}>
            <div className="candle-meter__track">
              <div
                className="candle-meter__fill"
                style={{ height: candleHeight }}
                aria-hidden="true"
              />
            </div>
            <span className="candle-meter__label">🕯</span>
          </div>
        )}
      </section>

      {/* Message log */}
      <Log entries={log} />

      {/* How to test card */}
      <section className="how-to-test" aria-labelledby="how-to-test-heading">
        <h2 id="how-to-test-heading">🕯 How to test</h2>
        <ul>
          <li>
            Open this link on <strong>two devices</strong>, or in{' '}
            <strong>two browser tabs</strong> on one laptop with speakers on.
          </li>
          <li>
            Put one in <strong>"Open the circle"</strong> (listening mode).
          </li>
          <li>
            Type a message on the other and tap <strong>"Summon"</strong>.
          </li>
          <li>Watch the message appear in the log on the receiving side.</li>
        </ul>
      </section>

      <footer>
        <p>
          Built with sound, silence, and a little help from{' '}
          <a
            href="https://github.com/ggerganov/ggwave"
            target="_blank"
            rel="noopener noreferrer"
          >
            ggwave
          </a>
          .
        </p>
      </footer>
    </main>
  );
}

export default App;
