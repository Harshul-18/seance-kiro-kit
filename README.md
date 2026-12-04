# Séance: talk through the dead zone

**Two devices. No signal, no internet. Messages travel through sound.**

Séance sends short messages between two nearby phones or laptops **through sound**, like a 1970s acoustic modem. A small AI running inside the browser can shrink each message into a telegram that fits the slow channel, and on the other side a haunted spirit board spells the message out and a ghostly voice reads it aloud.

**Live app:** https://harshul-18.github.io/seance-kiro-kit/

Kiroween 2026, category **Frankenstein**: modem-era data-over-sound, a modern on-device language model and a séance, stitched into one app.

## Why

Dead zones are real: wind farms, mountains, tunnels, disaster areas. When the network dies, two phones in the same room or valley can still talk, because every phone already has a speaker and a microphone.

## How to test (free, nothing to install)

**Two devices (best):**
1. Open the link on a phone and a laptop.
2. On the laptop, tap **Open the circle** and allow the microphone.
3. On the phone, type a message and tap **Summon**. Keep the devices within about a metre, with the volume up (on an iPhone, turn the silent switch off).
4. The phone chirps. The laptop's board lights up, the planchette spells the message, and a voice reads it.

**One laptop:** open the link in two tabs with the speakers on. Open the circle in one, send from the other.

**Offline:** after the first visit the app works with no network. Put the phone in airplane mode and try again.

**The oracle (optional):** on a device with WebGPU (recent Chrome or Edge on desktop), tap **Awaken the oracle**. It downloads a ~300 MB model once and then rewrites your messages as telegrams, entirely on your device.

## How it works

```
type or speak → telegram (rule-based scribe, or the oracle + validation)
  → frame (version, id, body, checksum) → ggwave FSK audio → speaker
  ~~~ air ~~~
mic (echo cancellation, noise suppression, auto gain all off) → ggwave decode
  → checksum → duplicate filter → spirit board + bell + voice + log
```

| Part | What it does |
| --- | --- |
| `src/core/frame.ts` | Frame `<V><ID2><BODY><CK2>` with a base36 checksum, so cut or merged messages are rejected |
| `src/core/telegram.ts` | Rule-based shortener: drops fillers, abbreviates (turbine 7 → T7), keeps negations and numbers, fits the 140-byte payload |
| `src/core/oracleCheck.ts` | Validates AI output: alphabet, length, and every number from the original must survive |
| `src/core/board.ts` | Spirit-board geometry and the planchette's path for a message |
| `src/audio/modem.ts` | ggwave (WASM) wrapper: send and listen, audible "fast" protocol |
| `src/audio/bell.ts` | Arrival bell synthesised with WebAudio (no audio files) |
| `src/ai/oracle.ts` | WebLLM with Qwen2.5-0.5B-Instruct in the browser, 10 s timeout, falls back to the scribe |
| `src/speech/voice.ts` | Slow, low spirit voice (speechSynthesis) and optional voice input |

Every advanced part has a fallback: no WebGPU means the rule-based scribe writes the telegram; no speech recognition means typing; reduced-motion users see the message without animation.

## Tests

`npm test` runs Vitest with **fast-check property-based tests**:

- `decode(encode(id, body))` returns exactly `{id, body}` for every valid body.
- Changing any one character of a frame is detected.
- `telegram(x)` always uses only the allowed alphabet, fits the limit, keeps numbers, and is idempotent.
- Every character of every telegram has a place on the board, and the board's steps rebuild the text exactly.
- Anything the oracle validator accepts satisfies the same rules.
- A ggwave loopback test: encode → audio → decode returns the frame.

## How it was built

**Kiro** (spec-driven): the steering files (`.kiro/steering`: product, tech, structure) and the spec (`.kiro/specs/seance`: requirements in EARS format, design, tasks) were written first. Kiro then implemented all tasks from the spec: the scaffold and deployment, the frame and telegram modules with their property tests, the ggwave modem, the end-to-end UI, the spirit board, voices, the oracle, the haunted design pass and this README.

## Tech

Vite, React, TypeScript (strict), ggwave, WebLLM, Web Speech API, WebAudio, vite-plugin-pwa (Workbox), Vitest, fast-check. Self-hosted fonts (IM Fell English, Cormorant Garamond). Deployed to GitHub Pages by GitHub Actions.

```bash
npm install
npm run dev     # local dev server
npm test        # unit and property tests
npm run build   # production build in dist/
```

## Licence

MIT, see [LICENSE](LICENSE).
