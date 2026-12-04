# Product: Seance

**One line:** Two devices with no signal and no internet exchange short messages **through sound**, like a 1970s acoustic modem. An AI running in the browser shrinks each message into a "telegram" that fits the slow channel, and a haunted spirit board spells the received message out and speaks it.

**Hackathon:** Kiroween 2026, category **Frankenstein** (stitching together technologies that don't belong together: data-over-sound from the modem era, a modern on-device language model, and a séance).

**Why it matters (one sentence for the pitch):** Dead zones are real: wind farms, mountains, tunnels, disasters. When the network dies, two phones in the same room or valley can still talk.

**Users:** anyone without signal; in the story, a field technician at a turbine and a colleague at the base.

**The demo moment:** a phone in airplane mode. The user says or types "Tell the base we're stuck at turbine 7, need help before dark". The AI turns it into "STUCK AT T7. SEND HELP BEFORE DUSK." The phone chirps; across the room the laptop's spirit board lights up, the planchette glides over the letters, and a ghostly voice reads it aloud.

**Principles:**
- **Judges must be able to test it for free:** one link, two devices (or two browser tabs on one laptop with the speakers on). No accounts, no keys, no paid APIs.
- **It must never break in a demo:** every advanced part has a simple fallback (the AI falls back to a rule-based shortener; voice input falls back to typing).
- **Works offline after the first visit** (PWA). That's the whole point of a dead-zone app.
- **Spooky, but readable:** dark candle-lit theme with high contrast for the message text.
- English only.
