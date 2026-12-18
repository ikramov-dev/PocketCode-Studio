# PocketCode Studio — starter build

Mobile-first coding workspace built with Vite + CodeMirror 6. This is an original implementation inspired by common mobile IDE workflows, not a copy of SPCK's proprietary code or branding.

## Included in this first build
- HTML, CSS and JavaScript editing with syntax highlighting
- File list and tabs
- Local project persistence using IndexedDB
- Live preview for a basic HTML/CSS/JS project
- Light/dark themes
- Import/export of `.pocketcode.json` project backups
- PWA manifest and service-worker shell cache
- Capacitor Android wrapper configuration

## Run / build
Requires Node.js 20+ on a computer or cloud development environment.

```bash
npm install
npm run dev
npm run build
```

## Android wrapper
After installing dependencies and building the web app:

```bash
npx cap add android
npx cap sync android
npx cap open android
```

Building a signed APK requires Android SDK/Gradle tooling. This repository contains the wrapper configuration, not a prebuilt APK.

## Current limitations
GitHub authentication/sync, terminal execution, AI provider integration, full project filesystem access and robust offline dependency caching are not implemented yet. The GitHub and AI buttons are clearly marked as planned. Never put API keys or personal access tokens in frontend source code.

## Architecture direction
Keep shared editor/workspace logic in `src/`; add platform-specific Capacitor plugins only where native filesystem, secure credential storage, share sheet or status-bar integration is needed.
