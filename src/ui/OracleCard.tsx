import { useEffect, useState } from 'react';
import * as oracle from '../ai/oracle';

interface OracleCardProps {
  awake: boolean;
  onAwake: () => void;
}

type State = 'checking' | 'asleep' | 'unsupported' | 'waking' | 'failed';

export function OracleCard({ awake, onAwake }: OracleCardProps) {
  const [state, setState] = useState<State>('checking');
  const [progress, setProgress] = useState(0);
  const [detail, setDetail] = useState('');
  const [stalled, setStalled] = useState(false);

  // WebLLM sometimes stalls on a download shard. Its cache keeps what already
  // arrived, so a reload and a second tap usually finish in seconds.
  useEffect(() => {
    if (state !== 'waking') return;
    setStalled(false);
    const t = window.setTimeout(() => setStalled(true), 30_000);
    return () => window.clearTimeout(t);
  }, [state, progress]);

  useEffect(() => {
    let alive = true;
    oracle.isAvailable().then((ok) => {
      if (alive) setState(ok ? 'asleep' : 'unsupported');
    });
    return () => {
      alive = false;
    };
  }, []);

  const wake = async () => {
    setState('waking');
    try {
      await oracle.awaken((fraction, text) => {
        setProgress(fraction);
        setDetail(text);
      });
      onAwake();
    } catch (err) {
      setDetail(err instanceof Error ? err.message : String(err));
      setState('failed');
    }
  };

  return (
    <section className={`oracle-card ${awake ? 'oracle-card--awake' : ''}`} aria-labelledby="oracle-heading">
      <h2 id="oracle-heading" className="oracle-heading">
        <span aria-hidden="true">👁</span> The oracle
      </h2>

      {awake ? (
        <p>
          The oracle is awake. A small language model runs <strong>inside this browser</strong> and rewrites your
          message as a telegram. No server, no internet.
        </p>
      ) : state === 'unsupported' ? (
        <p>The oracle sleeps on this device (no WebGPU). The rule-based scribe will write your telegram.</p>
      ) : state === 'waking' ? (
        <>
          <p>Summoning the oracle… the first time this downloads about 300 MB, then it is kept for offline use.</p>
          <div className="oracle-progress" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="oracle-progress__fill" style={{ width: `${Math.max(2, progress * 100)}%` }} />
          </div>
          <p className="oracle-detail">{detail}</p>
          {stalled && (
            <p className="oracle-detail">
              Stuck? Reload the page and tap Awaken again. What has downloaded is kept.
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            Optional: wake a small AI that runs entirely in your browser to write shorter, clearer telegrams. Without
            it, the rule-based scribe does the job.
          </p>
          {state === 'failed' && <p className="oracle-detail">The oracle would not wake: {detail}</p>}
          <button className="btn-oracle" onClick={wake} disabled={state === 'checking'}>
            Awaken the oracle
          </button>
        </>
      )}
    </section>
  );
}
