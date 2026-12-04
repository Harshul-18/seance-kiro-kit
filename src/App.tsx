import './App.css'

function App() {
  return (
    <main className="seance-root">
      <div className="candle-glow" aria-hidden="true" />
      <header>
        <h1 className="seance-title">SÉANCE</h1>
        <p className="seance-subtitle">talk through the dead zone</p>
      </header>

      <div className="spirits-greeting">
        <p className="spirits-text">Hello, spirits.</p>
        <p className="spirits-hint">
          The spirits await — messages travel through sound alone.
        </p>
      </div>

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
          <li>Watch the spirit board receive the message through sound.</li>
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
  )
}

export default App
