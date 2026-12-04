export interface LogEntry {
  text: string;
  direction: 'sent' | 'received';
  time: Date;
}

interface LogProps {
  entries: LogEntry[];
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function Log({ entries }: LogProps) {
  if (entries.length === 0) {
    return (
      <section className="log" aria-labelledby="log-heading">
        <h2 id="log-heading" className="log-heading">
          Transmissions
        </h2>
        <p className="log-empty">The spirits are quiet. No messages yet.</p>
      </section>
    );
  }

  return (
    <section className="log" aria-labelledby="log-heading">
      <h2 id="log-heading" className="log-heading">
        Transmissions
      </h2>
      <ul className="log-list" aria-label="Message log">
        {[...entries].reverse().map((entry, i) => (
          <li
            key={entries.length - 1 - i}
            className={`log-entry log-entry--${entry.direction}`}
          >
            <span className="log-direction">
              {entry.direction === 'sent' ? '▶ Sent' : '◀ Received'}
            </span>
            <span className="log-text">{entry.text}</span>
            <time className="log-time" dateTime={entry.time.toISOString()}>
              {formatTime(entry.time)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
