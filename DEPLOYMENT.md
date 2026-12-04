# Deployment Information

## Live Site

**URL**: [https://harshul-18.github.io/seance-kiro-kit/](https://harshul-18.github.io/seance-kiro-kit/)

The site is live and accessible via HTTPS with PWA support enabled.

## Testing on Mobile

### Option 1: Direct URL
1. Open the URL above on your phone's browser
2. The site will load with HTTPS (required for microphone access)
3. After the first visit, the site works fully offline

### Option 2: QR Code
Generate a QR code for the URL above and scan it with your phone camera to quickly access the site.

You can generate one at: https://www.qr-code-generator.com/

## Deployment Details

- **Platform**: GitHub Pages
- **CI/CD**: GitHub Actions (deploys automatically on push to `main`)
- **PWA**: Service worker active, offline-capable after first load
- **HTTPS**: Enforced by GitHub Pages
- **Base Path**: `/seance-kiro-kit/` (configured in vite.config.ts)

## Repository

**GitHub**: [https://github.com/Harshul-18/seance-kiro-kit](https://github.com/Harshul-18/seance-kiro-kit)

## Verification Checklist

- [x] Site loads over HTTPS
- [x] PWA manifest available at `/manifest.webmanifest`
- [x] Service worker registered at `/sw.js`
- [x] Icons accessible (192x192 and 512x512)
- [x] "Hello, spirits" page displays correctly
- [x] Mobile-responsive layout
- [x] GitHub Actions workflow configured and passing

## Next Steps

Future tasks will add:
- Frame encoding/decoding (Task 2)
- Telegram shortening (Task 3)
- Audio modem with ggwave (Task 4)
- Full UI with spirit board (Tasks 5-7)
- AI oracle integration (Task 8)
- Final design polish (Tasks 9-11)
