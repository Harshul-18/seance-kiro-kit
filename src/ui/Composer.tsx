import { useState, useEffect, useRef } from 'react';
import { telegram, sanitize } from '../core/telegram';
import { MAX_BODY } from '../core/frame';
import * as oracle from '../ai/oracle';
import * as voice from '../speech/voice';

interface ComposerProps {
  /** Resolves true when the telegram was sent, so the composer can clear. */
  onSummon: (telegramText: string) => Promise<boolean>;
  disabled: boolean;
  oracleAwake: boolean;
}

type Author = 'scribe' | 'oracle' | 'you';

const ORACLE_DEBOUNCE_MS = 900;

export function Composer({ onSummon, disabled, oracleAwake }: ComposerProps) {
  const [rawText, setRawText] = useState('');
  const [telegramText, setTelegramText] = useState('');
  const [author, setAuthor] = useState<Author>('scribe');
  const [oracleThinking, setOracleThinking] = useState(false);
  const [hearing, setHearing] = useState(false);
  const request = useRef(0);

  // The scribe writes instantly; the oracle (if awake) tries to do better a moment later.
  useEffect(() => {
    const id = ++request.current;
    if (!rawText.trim()) {
      setTelegramText('');
      setAuthor('scribe');
      setOracleThinking(false);
      return;
    }
    setTelegramText(telegram(rawText));
    setAuthor('scribe');
    if (!oracleAwake) return;

    const timer = window.setTimeout(async () => {
      setOracleThinking(true);
      const better = await oracle.shorten(rawText);
      if (id !== request.current) return; // the message changed meanwhile
      setOracleThinking(false);
      if (better) {
        setTelegramText(better);
        setAuthor('oracle');
      }
    }, ORACLE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [rawText, oracleAwake]);

  const handleSummon = async () => {
    const body = sanitize(telegramText);
    if (!body) return;
    if (await onSummon(body)) {
      request.current++;
      setRawText('');
      setTelegramText('');
      setOracleThinking(false);
    }
  };

  const handleHear = async () => {
    setHearing(true);
    const heard = await voice.listenOnce();
    setHearing(false);
    if (heard) setRawText(heard);
  };

  const isTooLong = telegramText.length > MAX_BODY;
  const canSummon = telegramText.trim() !== '' && !disabled && !isTooLong;

  const authorLabel = oracleThinking
    ? 'the oracle is writing…'
    : { scribe: 'written by the scribe', oracle: 'written by the oracle', you: 'edited by you' }[author];

  return (
    <section className="composer" aria-labelledby="composer-heading">
      <h2 id="composer-heading" className="visually-hidden">
        Compose a message
      </h2>

      <div className="composer-row">
        <label htmlFor="raw-message" className="composer-label">
          Your message
        </label>
        {voice.canListen() && (
          <button
            type="button"
            className={`btn-mic ${hearing ? 'btn-mic--hearing' : ''}`}
            onClick={handleHear}
            disabled={disabled || hearing}
            aria-label="Speak your message"
          >
            {hearing ? 'Listening…' : '🎙 Speak'}
          </button>
        )}
      </div>
      <textarea
        id="raw-message"
        className="composer-textarea"
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder="What should the spirits carry? e.g. Tell the base we're stuck at turbine 7…"
        rows={3}
        disabled={disabled}
      />

      <div className="telegram-preview">
        <label htmlFor="telegram-text" className="telegram-label">
          <span>
            Telegram <span className={`telegram-author telegram-author--${oracleThinking ? 'thinking' : author}`}>{authorLabel}</span>
          </span>
          <span className="char-counter" aria-live="polite">
            {telegramText.length}/{MAX_BODY}
            {isTooLong && <span className="error-hint"> — too long</span>}
          </span>
        </label>
        <input
          id="telegram-text"
          type="text"
          className={`telegram-input ${isTooLong ? 'error' : ''}`}
          value={telegramText}
          onChange={(e) => {
            request.current++; // the user's edit wins over a pending oracle answer
            setOracleThinking(false);
            setTelegramText(e.target.value.toUpperCase());
            setAuthor('you');
          }}
          placeholder="The telegram appears here"
          disabled={disabled}
          autoCapitalize="characters"
          spellCheck={false}
        />
      </div>

      <button className="btn-summon" onClick={handleSummon} disabled={!canSummon}>
        Summon
      </button>
    </section>
  );
}
