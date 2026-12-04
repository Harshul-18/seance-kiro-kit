import { useState, useEffect } from 'react';
import { telegram } from '../core/telegram';
import { MAX_BODY } from '../core/frame';

interface ComposerProps {
  onSummon: (telegramText: string) => void;
  disabled: boolean;
}

export function Composer({ onSummon, disabled }: ComposerProps) {
  const [rawText, setRawText] = useState('');
  const [telegramText, setTelegramText] = useState('');

  // Auto-generate telegram preview when raw text changes
  useEffect(() => {
    if (rawText.trim()) {
      setTelegramText(telegram(rawText));
    } else {
      setTelegramText('');
    }
  }, [rawText]);

  const handleSummon = () => {
    if (telegramText.trim()) {
      onSummon(telegramText);
    }
  };

  const isTooLong = telegramText.length > MAX_BODY;
  const canSummon = telegramText.trim() && !disabled && !isTooLong;

  return (
    <section className="composer" aria-labelledby="composer-heading">
      <h2 id="composer-heading" className="visually-hidden">
        Compose Message
      </h2>

      <label htmlFor="raw-message" className="composer-label">
        Your message
      </label>
      <textarea
        id="raw-message"
        className="composer-textarea"
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder="Type your message here..."
        rows={3}
        disabled={disabled}
      />

      <div className="telegram-preview">
        <label htmlFor="telegram-text" className="telegram-label">
          Telegram preview (editable)
          <span className="char-counter" aria-live="polite">
            {telegramText.length}/{MAX_BODY}
            {isTooLong && <span className="error-hint"> — TOO LONG</span>}
          </span>
        </label>
        <input
          id="telegram-text"
          type="text"
          className={`telegram-input ${isTooLong ? 'error' : ''}`}
          value={telegramText}
          onChange={(e) => setTelegramText(e.target.value)}
          placeholder="Telegram will appear here"
          disabled={disabled}
        />
      </div>

      <button
        className="btn-summon"
        onClick={handleSummon}
        disabled={!canSummon}
        aria-label="Summon the spirits to send your message"
      >
        Summon
      </button>
    </section>
  );
}
