# Mini Event Analytics Engine (Node.js)

A minimal analytics backend + tiny dashboard to track events from web/mobile apps.

## Features
- `POST /track` to submit events
- `GET /stats` aggregated summary (total events, unique users, events by platform, top events)
- `GET /events` raw events
- `GET /export` download events as CSV
- Tiny frontend at `/` to send events and view stats

## Run locally

1. Create project folder and paste files:
   - `package.json`, `server.js`, `events.json`, folder `public/index.html`

2. Install:
```bash
npm install
