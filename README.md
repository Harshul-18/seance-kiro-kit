# Seance

**Talk through the dead zone: send messages via sound with no network.**

A Progressive Web App that transmits short messages between devices using sound waves (via [ggwave](https://github.com/ggerganov/ggwave)). No WiFi, no cellular—just audio. Built as a haunted spirit board experience.

## 🕯️ Live Demo

[https://harshulnanda.github.io/seance-kiro-kit/](https://harshulnanda.github.io/seance-kiro-kit/)

## ✨ Features

- **Offline-first**: Works fully offline after the first visit
- **Sound-based communication**: Transmit messages through speakers/microphone using ggwave
- **Spirit board interface**: Messages animate character-by-character on a Ouija-style board
- **AI telegram shortener**: Optional WebLLM-powered message compression (WebGPU required)
- **Voice input/output**: Speak your message, hear received messages
- **PWA**: Install on any device, works like a native app

## 🧪 How to Test

**Two devices:**
1. Open the link on two phones/tablets
2. Put one device in "Open the circle" (listening mode)
3. Type a message on the other and tap "Summon"
4. Watch the spirit board animate the received message

**One device:**
1. Open two browser tabs
2. Turn your volume up
3. Set one tab to "Open the circle"
4. Send from the other tab

## 🛠️ Tech Stack

- **Framework**: Vite + React + TypeScript (strict mode)
- **Communication**: ggwave (WASM)
- **AI**: WebLLM (optional, requires WebGPU)
- **PWA**: vite-plugin-pwa with Workbox
- **Hosting**: GitHub Pages
- **Testing**: Property-based tests with fast-check

## 📦 Development

```bash
npm install
npm run dev
```

## 🏗️ Built with Kiro

This project was built using Kiro, an AI-powered development environment. The development process included:

- **Specification-driven workflow**: Requirements → Design → Tasks
- **Property-based testing**: Verification of core protocols (frame encoding, telegram shortening)
- **Tech steering**: Pre-defined architectural decisions
- **Automated deployment**: GitHub Actions configured from spec

## 📄 License

MIT License - see [LICENSE](LICENSE)
