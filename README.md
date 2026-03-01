# SkyRift (ASTRA SKY LABS) — "Crazy" Competitive MVP

SkyRift is a gamified “space‑weather radar” for the real sky — built for competitive, social, irl play.

This repo contains:
- `backend/` FastAPI + Postgres (JWT auth, Tonight feed, Daily quests, **Proof Captures**, **Leaderboards**, **Squads**, optional live feeds)
- `mobile/` Expo React Native app (Tonight, AR Compass, Quests, **Capture**, **Leaderboards**, Profile/Squad)

Crazy differentiators implemented:
- **Proof‑of‑View Captures**: time‑limited challenge token + geo/EXIF metadata + server‑stored media → earns points.
- **City + Squad leaderboards**: daily points aggregated from captures (city, squad, global).
- **Squads**: create/join/leave squads with a short join code.
- **Live data (optional)**: set `FORECAST_MODE=live` to use NOAA SWPC + Open‑Meteo; auto‑fallback to stub offline.

Quick start:
1) `cd backend && docker compose up --build`
2) `cd mobile && npm install && npx expo start`

See `backend/README.md` and `mobile/README.md` for details.
