# SkyRift Backend

## Run (recommended)

```bash
docker compose up --build
```

API: http://localhost:8000
Docs: http://localhost:8000/docs

## Environment

Set via `docker-compose.yml`.

Key env vars:
- `FORECAST_MODE=live|stub`
  - `live` uses NOAA SWPC (OVATION aurora oval + Kp) + Open‑Meteo cloud cover.
  - `stub` is deterministic and works offline.
- `MEDIA_DIR` (default `/data/uploads`) where proof captures are stored and served at `/media/...`.

## New "crazy" endpoints

- `POST /captures/challenge` → mint a 5‑minute challenge token.
- `POST /captures/upload` → multipart upload with `challenge_id` + metadata.
- `GET /leaderboards/city|squad|global` → daily leaderboards.
- `POST /squads`, `POST /squads/join`, `POST /squads/leave`, `GET /squads/me`.

