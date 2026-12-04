# Tech

- **Stack:** Vite + React + TypeScript (strict). No backend. Static site.
- **Hosting:** GitHub Pages through a GitHub Actions workflow on every push to `main` (HTTPS is required for the microphone). Set Vite's `base` to the repository name.
- **Offline:** `vite-plugin-pwa`. Precache the app shell, fonts, the ggwave WASM and sounds, so the app works in airplane mode after the first visit. The language model files are cached by its own library after the first download.
- **Data over sound:** the `ggwave` npm package (WASM). Before writing code, read its README and examples to confirm the API and the maximum payload per message (expected about 140 bytes) and pick a protocol that is reliable through air (audible "fast" or "normal"). Microphone constraints: `echoCancellation: false`, `noiseSuppression: false`, `autoGainControl: false` (the defaults destroy the signal). Create the AudioContext only after a user tap.
- **Telegram AI:** `@mlc-ai/web-llm` with the smallest instruction-tuned model it ships (check its model list; prefer a ~0.5B to 1.5B q4 model). It loads **only when the user taps "Awaken the oracle"** and needs WebGPU. A deterministic **rule-based shortener** is always available and is the default.
- **Voice out:** the Web Speech API `speechSynthesis` (works offline with local voices): slow rate (~0.8), low pitch (~0.6).
- **Voice in (optional):** the Web Speech API `SpeechRecognition` when available (Chrome may need internet for it). If unavailable, hide the mic button; typing always works.
- **Fonts:** self-hosted (e.g. "IM Fell English" for the board, a readable serif for messages), with no Google Fonts requests at runtime.
- **Tests:** Vitest + **fast-check** (property-based tests) for all pure logic.
- **Licence:** MIT.
- **Keep dependencies few;** no UI kits.
