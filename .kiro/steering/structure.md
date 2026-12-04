# Structure

```
src/
  core/          pure, tested logic (no DOM)
    telegram.ts      rule-based shortener + limits
    frame.ts         message frame: encode/decode, checksum
    board.ts         letter positions on the spirit board, planchette path
  audio/
    modem.ts         ggwave wrapper: init, send(text), listen(onMessage), stop
  ai/
    oracle.ts        WebLLM loader + shorten(text) with validation and fallback
  speech/
    voice.ts         speak(text), listen once (optional)
  ui/
    App.tsx, Board.tsx, Composer.tsx, Log.tsx, Settings.tsx, styles.css
tests/           *.test.ts and *.property.test.ts
```

Rules:
- `core/` must not import browser APIs, so everything in it is testable with property-based tests.
- Every async browser feature (`audio`, `ai`, `speech`) exposes a `isAvailable()` and degrades gracefully.
- Small files, clear names, no dead code. Comments explain *why*.
