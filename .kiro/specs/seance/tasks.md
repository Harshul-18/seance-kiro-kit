# Tasks: Seance (in order; ship a working link early)

- [-] 1. Scaffold Vite + React + TS, MIT licence, README skeleton, GitHub Actions deploy to GitHub Pages, PWA plugin. Deploy a "Hello, spirits" page and confirm the public HTTPS link works on a phone. _(R6)_
- [ ] 2. `core/frame.ts` + property tests (round trip, mutation detection). _(R1, R2)_
- [ ] 3. `core/telegram.ts` (rule-based) + property tests (alphabet, length, idempotent, numbers kept). _(R3.2)_
- [ ] 4. `audio/modem.ts` with ggwave: confirm API and payload limit, set `MAX_PAYLOAD`; send and listen with processing off; level meter. Manual test: phone sends, laptop receives. _(R1, R2)_
- [ ] 5. Minimal UI wiring: composer → telegram preview → Summon; Open the circle → received text in the log. **Checkpoint: the end-to-end demo works between two devices.**
- [ ] 6. Spirit board (`core/board.ts` + `Board.tsx`) with planchette animation, Skip, reduced motion. _(R4)_
- [ ] 7. Voice out (+ mute) and optional voice in. _(R5)_
- [ ] 8. Oracle with WebLLM: awaken with progress, shorten with validation + timeout fallback, WebGPU check. _(R3.3–R3.5)_
- [ ] 9. Haunted design pass: candle flicker, parchment text, arrival bell (generated with WebAudio, no files needed), mobile layout, contrast check. _(R7)_
- [ ] 10. Offline check: load once, airplane mode, reload, send/receive works. "How to test" card. _(R6)_
- [ ] 11. README: what it is, how to test (one device or two), how Kiro was used (specs, steering, hooks, property-based tests), tech, licence. Screenshots.
