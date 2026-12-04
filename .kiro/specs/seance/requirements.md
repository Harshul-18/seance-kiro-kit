# Requirements: Seance

## R1 Send a message through sound
**User story:** As someone without signal, I want to send a short message to a nearby device through sound, so that we can communicate with no network.
1. WHEN the user taps "Summon" with a telegram ready, THE app SHALL transmit it as sound through the speaker using ggwave.
2. WHILE transmitting, THE app SHALL show a pulsing "Speaking to the other side…" state and disable sending.
3. THE app SHALL never transmit more than the ggwave payload limit; longer telegrams SHALL be rejected with a clear message before sending.
4. WHEN transmission ends, THE app SHALL add the message to the log as "Sent".

## R2 Receive a message through sound
1. WHEN the user taps "Open the circle" (listening), THE app SHALL request the microphone with echo cancellation, noise suppression and auto gain turned off.
2. WHILE listening, THE app SHALL show a live sound-level meter (candle flame size follows the level).
3. WHEN a valid frame is decoded, THE app SHALL show it on the spirit board (R4), speak it (R5) and add it to the log as "Received".
4. IF a frame fails its checksum, THEN THE app SHALL ignore it and show "The spirits are unclear. Ask them to repeat."
5. THE app SHALL ignore a frame identical to one received in the last 10 seconds (duplicate from a resend).

## R3 Shorten the message into a telegram
1. WHEN the user types or speaks a message, THE app SHALL produce a telegram preview before sending.
2. THE rule-based shortener SHALL always be available and SHALL output only uppercase A–Z, 0–9, space and `. , ? ! -`, at most the payload limit (after framing).
3. WHEN the oracle (WebLLM) is awake, THE app SHALL use it to shorten the message, and SHALL validate the result with the same rules; IF the result is invalid, empty or longer than the limit, or takes longer than 10 s, THEN THE app SHALL use the rule-based telegram.
4. THE user SHALL be able to edit the telegram before sending.
5. THE AI SHALL keep numbers, names and places from the original message (validation: every number in the original appears in the telegram, else fall back).

## R4 Spirit board
1. THE board SHALL show the letters A–Z, digits 0–9, YES, NO and GOODBYE in the classic arc layout.
2. WHEN a message is received, THE planchette SHALL glide to each character in order (about 250 ms per character; spaces pause), and the revealed text SHALL build up below the board.
3. THE user SHALL be able to tap "Skip" to show the whole text at once.
4. WHERE the user prefers reduced motion, THE board SHALL show the text without animation.

## R5 Voices
1. WHEN a message is received, THE app SHALL speak it with a slow, low voice; a toggle SHALL mute speech.
2. WHERE speech recognition is available, THE composer SHALL show a mic button that fills the message box from speech.

## R6 Works offline and for judges
1. AFTER the first visit, THE app SHALL load and work fully with no network (except the oracle model if never downloaded).
2. THE app SHALL show a "How to test" card: open the link on two devices, or two tabs on one laptop with speakers on, put one in "Open the circle", send from the other.
3. THE app SHALL work in current Chrome, Edge and Safari on desktop and mobile; the oracle only where WebGPU exists, with the message "The oracle sleeps on this device. The rule-based scribe will write your telegram."

## R7 Haunted design
1. Dark, candle-lit board with a subtle flicker; parchment-coloured message text with high contrast (WCAG AA).
2. Sounds: a soft bell when a message arrives (no copyrighted audio).
3. Fully usable on a phone in portrait.
