# SkyRift Mobile (Expo)

## Run

Prereqs: Node 18+.

```bash
npm install
npx expo start
```

New tabs:
- **Capture**: proof-of-view photo capture + upload.
- **Leaderboards**: city / squad / global daily points.

Set the backend URL:
- Default: `http://localhost:8000` (works on iOS Simulator)
- For a physical phone, set `EXPO_PUBLIC_API_BASE` to your computer's LAN IP, e.g. `http://192.168.1.50:8000`.

Example:
```bash
EXPO_PUBLIC_API_BASE=http://192.168.1.50:8000 npx expo start
```
