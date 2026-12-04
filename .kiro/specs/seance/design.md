# Design: Seance

## Flow
Composer (type or speak) → `telegram` (rule-based, or the oracle + validation) → editable preview → `frame.encode` → `modem.send` → sound → other device `modem.listen` → `frame.decode` (checksum) → duplicate filter → Board animation + `voice.speak` + Log.

## Frame format (`core/frame.ts`)
`<V><ID2><BODY><CK2>`: version char `1`, a 2-char base36 message id, the telegram body, and a 2-char base36 checksum (sum of char codes mod 1296). Total length ≤ `MAX_PAYLOAD` (from the ggwave limit). `decode` returns `{id, body}` or `null` when the checksum or format fails. ggwave already has error correction; the checksum guards against cut or merged messages.

## Rule-based telegram (`core/telegram.ts`)
1. Normalise: trim, collapse whitespace, transliterate accents (ä→AE, é→E…), uppercase.
2. Drop filler words (PLEASE, THE, A, AN, JUST, REALLY, VERY, THAT, I THINK…), keep negations (NOT, NO, NEVER).
3. Abbreviate common words (TURBINE→T, NUMBER→NO, BEFORE→BEFORE, MINUTES→MIN, HOURS→H, EMERGENCY→SOS…).
4. Replace characters outside the alphabet; keep `. , ? ! -`.
5. Truncate at a word boundary to fit `MAX_BODY = MAX_PAYLOAD - 5`.
Pure, deterministic, property-tested.

## Oracle (`ai/oracle.ts`)
- `awaken(onProgress)` loads the WebLLM model (progress bar on screen; cached for later).
- `shorten(text)`: system prompt "Rewrite the message as a terse telegram, max N characters, uppercase, keep all numbers, names and places, no new facts. Output the telegram only." Temperature 0.2, max tokens small. Then `telegram.sanitize` + validation (R3.3, R3.5); fall back on any failure or a 10 s timeout.
- **Confirmed smallest model**: `Qwen2.5-0.5B-Instruct-q4f16_1-MLC` (~0.5B q4, available in `@mlc-ai/web-llm` prebuiltAppConfig). Falls back to Llama-3.2-1B-Instruct-q4f16_1-MLC if needed.

## Modem (`audio/modem.ts`)
**Confirmed ggwave JS API (from npm package `ggwave`):**
- Import: `import ggwaveFactory from 'ggwave'`
- Init: `const ggwave = await ggwaveFactory(); const instance = ggwave.init(ggwave.getDefaultParameters())`
- Encode: `ggwave.encode(instance, text, ggwave.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST, 50)` → returns an **Int8Array holding the raw bytes of float32 samples**; view it as a Float32Array before playing
- Decode: `ggwave.decode(instance, new Int8Array(float32Samples.buffer))` (an Int8Array view of the float samples, 1024 per call) → returns bytes; decode with `new TextDecoder("utf-8")`
- **MAX_PAYLOAD = 140 bytes** (confirmed: `kMaxLengthVarible = 140` in ggwave.h; the npm package ships with this default)
- **Protocol**: `GGWAVE_PROTOCOL_AUDIBLE_FAST` (protocol id 1, 40 freq steps, 6 frames/tx, 3 bytes/tx) — best balance of speed and reliability through air
- `init()` after a user gesture: AudioContext, load ggwave WASM, create instance with sample rates matching the context.
- `send(text)`: encode with AUDIBLE_FAST and volume 50 (10 was too quiet over the air), play through an AudioBufferSourceNode; resolve when playback ends.
- `listen(onMessage, onLevel)`: getUserMedia with `{ echoCancellation: false, noiseSuppression: false, autoGainControl: false }`, ScriptProcessor/AudioWorklet feeding Float32 samples to ggwave decode; report RMS level for the candle.
- `stop()`. Never listen and send at the same time on one device (pause listening while sending).

## Board (`ui/Board.tsx`)
SVG board: two arcs of letters, a row of digits, YES/NO top corners, GOODBYE bottom. `core/board.ts` maps each character to an (x, y) target; the planchette animates between targets with CSS transforms. Revealed text below in large parchment type.

## Screens (single page)
- Header: "SEANCE: talk through the dead zone", with a status sigil (Listening / Speaking / Silent).
- Board (centre).
- Composer: text area + mic, telegram preview (editable) with a character counter, "Summon" button.
- Circle toggle: "Open the circle" / "Close the circle", plus the candle level meter.
- Oracle card: "Awaken the oracle" (download size and WebGPU notice) or "The oracle is awake".
- Log of sent/received messages with times.
- "How to test" card (R6.2), collapsible.

## Testing
Property-based (fast-check):
- `decode(encode(id, body)) == {id, body}` for every valid body.
- Changing any one char of an encoded frame makes `decode` return null or a different id/body that fails the checksum (at least 99% of mutations).
- `telegram(x)` always satisfies the alphabet and length rules, for any input string, and is idempotent: `telegram(telegram(x)) == telegram(x)`.
- Every number in `x` that fits within the length limit appears in `telegram(x)`.
- `board.target(c)` exists for every character in the alphabet.
Unit tests for the duplicate filter and oracle validation.
