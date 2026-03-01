from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
from typing import Any

import httpx

from app.core.config import settings


def _seed_for(lat: float, lon: float, dt: datetime) -> int:
    key = f"{lat:.3f}:{lon:.3f}:{dt.date().isoformat()}".encode("utf-8")
    digest = hashlib.sha256(key).digest()
    return int.from_bytes(digest[:8], "big")


def _rng_unit(seed: int, i: int) -> float:
    # Deterministic pseudo-random number in [0,1)
    x = (seed ^ (0x9E3779B97F4A7C15 * (i + 1))) & 0xFFFFFFFFFFFFFFFF
    x ^= (x >> 30) & 0xFFFFFFFFFFFFFFFF
    x *= 0xBF58476D1CE4E5B9
    x &= 0xFFFFFFFFFFFFFFFF
    x ^= (x >> 27) & 0xFFFFFFFFFFFFFFFF
    x *= 0x94D049BB133111EB
    x &= 0xFFFFFFFFFFFFFFFF
    x ^= (x >> 31) & 0xFFFFFFFFFFFFFFFF
    return (x % 10_000_000) / 10_000_000.0


@dataclass
class Forecast:
    aurora_probability: float
    kp_index: float
    cloud_cover: float
    window_start: datetime
    window_end: datetime
    direction_deg: float
    elevation_deg: float
    summary: str


def generate_stub_forecast(lat: float, lon: float, now: datetime | None = None) -> Forecast:
    now = now or datetime.now(timezone.utc)
    seed = _seed_for(lat, lon, now)

    # Aurora likelihood boosted by latitude (simple heuristic)
    lat_boost = min(max((abs(lat) - 40) / 30, 0.0), 1.0)

    base = _rng_unit(seed, 0)
    aurora_probability = min(max(0.08 + 0.75 * lat_boost * (0.35 + 0.65 * base), 0.0), 1.0)

    kp_index = min(9.0, 1.5 + 6.5 * aurora_probability)

    cloud_cover = min(max(_rng_unit(seed, 1) * 0.95, 0.0), 1.0)

    # Best window: pick a 90-minute window between 18:00–02:00 local-ish (approx by lon)
    offset_hours = lon / 15.0
    approx_local = now + timedelta(hours=offset_hours)
    start_local = approx_local.replace(hour=18, minute=0, second=0, microsecond=0)
    if approx_local.hour > 2:
        start_local = start_local + timedelta(days=1)

    start_shift = int(_rng_unit(seed, 2) * 8 * 60)
    window_start_local = start_local + timedelta(minutes=start_shift)
    window_end_local = window_start_local + timedelta(minutes=90)

    window_start = window_start_local - timedelta(hours=offset_hours)
    window_end = window_end_local - timedelta(hours=offset_hours)

    base_dir = 0.0 if lat >= 0 else 180.0
    direction_deg = (base_dir + (_rng_unit(seed, 3) - 0.5) * 50.0) % 360.0
    elevation_deg = 6.0 + _rng_unit(seed, 4) * 18.0

    go = aurora_probability > 0.35 and cloud_cover < 0.55
    if go:
        summary = "Go! Decent chance of activity — find a dark spot and look in the suggested direction."
    elif aurora_probability > 0.35:
        summary = "High activity potential, but clouds may block visibility. Watch for gaps."
    else:
        summary = "Low activity tonight. Still good for stargazing and planet hunting if skies are clear."

    return Forecast(
        aurora_probability=float(round(aurora_probability, 3)),
        kp_index=float(round(kp_index, 2)),
        cloud_cover=float(round(cloud_cover, 3)),
        window_start=window_start,
        window_end=window_end,
        direction_deg=float(round(direction_deg, 1)),
        elevation_deg=float(round(elevation_deg, 1)),
        summary=summary,
    )


class _Cache:
    def __init__(self):
        self._store: dict[str, tuple[datetime, Any]] = {}

    def get(self, key: str) -> Any | None:
        hit = self._store.get(key)
        if not hit:
            return None
        expires, value = hit
        if datetime.now(timezone.utc) >= expires:
            self._store.pop(key, None)
            return None
        return value

    def set(self, key: str, value: Any, ttl_s: int) -> None:
        self._store[key] = (datetime.now(timezone.utc) + timedelta(seconds=ttl_s), value)


_cache = _Cache()


async def _fetch_json(url: str, ttl_s: int) -> Any:
    cached = _cache.get(url)
    if cached is not None:
        return cached
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(url)
        r.raise_for_status()
        data = r.json()
    _cache.set(url, data, ttl_s=ttl_s)
    return data


def _lon_to_0_359(lon: float) -> int:
    x = lon % 360.0
    if x < 0:
        x += 360.0
    return int(round(x)) % 360


def _clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


async def _aurora_prob_noaa(lat: float, lon: float) -> float:
    # OVATION "latest" endpoint (grid stored as list of [lon, lat, value])
    url = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json"
    aurora = await _fetch_json(url, ttl_s=5 * 60)
    coords = aurora.get("coordinates")
    if not isinstance(coords, list) or len(coords) < 181 * 360:
        raise ValueError("Unexpected aurora grid")

    lat_idx = int(round(_clamp(lat, -90.0, 90.0) + 90.0))  # -90..90 -> 0..180
    lon_idx = _lon_to_0_359(lon)
    # Cartopy example reshapes to (181, 360) with order='F' meaning:
    # idx = lat + lon * 181
    idx = lat_idx + lon_idx * 181
    val = coords[idx][2]
    return float(_clamp(float(val), 0.0, 100.0) / 100.0)


def _parse_kp_rows(data: Any) -> list[dict[str, Any]]:
    # Some SWPC product JSON files are list-of-lists where row 0 is headers.
    # Others are list-of-dicts.
    if isinstance(data, list) and data:
        if isinstance(data[0], dict):
            return [d for d in data if isinstance(d, dict)]
        if isinstance(data[0], list):
            headers = data[0]
            rows = []
            for r in data[1:]:
                if isinstance(r, list) and len(r) >= len(headers):
                    rows.append({str(headers[i]): r[i] for i in range(len(headers))})
            return rows
    return []


async def _kp_now_noaa() -> float:
    # Prefer the official products endpoint (small & stable listing)
    url = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json"
    data = await _fetch_json(url, ttl_s=5 * 60)
    rows = _parse_kp_rows(data)
    if not rows:
        raise ValueError("Unexpected Kp format")

    # Pick the last observed value if present, else last numeric kp
    def kp_of(row: dict[str, Any]) -> float | None:
        kp = row.get("kp") or row.get("Kp") or row.get("planetary_k_index")
        if kp is None:
            return None
        try:
            return float(kp)
        except Exception:
            return None

    observed_rows = [r for r in rows if str(r.get("observed") or r.get("type") or "").lower() == "observed"]
    candidates = observed_rows or rows
    for r in reversed(candidates):
        v = kp_of(r)
        if v is not None:
            return float(_clamp(v, 0.0, 9.0))
    raise ValueError("No kp value")


async def _cloud_now_openmeteo(lat: float, lon: float) -> float:
    # No key required.
    # Docs: https://open-meteo.com/en/docs
    # Note: Open-Meteo renamed "cloudcover" -> "cloud_cover" in newer API versions.
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat:.4f}&longitude={lon:.4f}"
        "&hourly=cloud_cover&timezone=UTC"
    )
    data = await _fetch_json(url, ttl_s=10 * 60)
    hourly = (data or {}).get("hourly") or {}
    times = hourly.get("time") or []
    clouds = hourly.get("cloud_cover") or hourly.get("cloudcover") or []
    if not (isinstance(times, list) and isinstance(clouds, list) and times and clouds):
        raise ValueError("Unexpected cloud format")

    # Match the current hour in UTC. Open-Meteo returns bare ISO strings like "2025-01-15T12:00".
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    now_str = now.strftime("%Y-%m-%dT%H:%M")
    try:
        idx = times.index(now_str)
        return float(_clamp(float(clouds[idx]) / 100.0, 0.0, 1.0))
    except ValueError:
        # Fallback: average first 3 hours
        vals = []
        for v in clouds[:3]:
            try:
                vals.append(float(v) / 100.0)
            except Exception:
                pass
        if not vals:
            raise ValueError("No cloud values")
        return float(_clamp(sum(vals) / len(vals), 0.0, 1.0))


async def generate_live_forecast(lat: float, lon: float, now: datetime | None = None) -> Forecast:
    now = now or datetime.now(timezone.utc)

    aurora_probability = await _aurora_prob_noaa(lat, lon)
    kp_index = await _kp_now_noaa()
    cloud_cover = await _cloud_now_openmeteo(lat, lon)

    # A lightweight "best window" heuristic: the next 30–120 minutes.
    window_start = now + timedelta(minutes=30)
    window_end = window_start + timedelta(minutes=90)

    # Direction: aurora is generally poleward.
    direction_deg = 0.0 if lat >= 0 else 180.0
    # Elevation: based on latitude and aurora probability (very rough)
    elevation_deg = _clamp(4.0 + 30.0 * aurora_probability + 0.2 * abs(lat - 65.0), 4.0, 35.0)

    go = aurora_probability > 0.25 and cloud_cover < 0.6
    if go:
        summary = "Go! Live data looks promising — get dark, get north/south-facing, and shoot long exposure."
    elif aurora_probability > 0.25:
        summary = "Activity is possible, but clouds look rough. Hunt for gaps or drive to clear pockets."
    else:
        summary = "Low activity right now. Use tonight for satellites, planets, or timelapse practice."

    return Forecast(
        aurora_probability=float(round(aurora_probability, 3)),
        kp_index=float(round(kp_index, 2)),
        cloud_cover=float(round(cloud_cover, 3)),
        window_start=window_start,
        window_end=window_end,
        direction_deg=float(round(direction_deg, 1)),
        elevation_deg=float(round(elevation_deg, 1)),
        summary=summary,
    )


async def get_forecast(lat: float, lon: float, now: datetime | None = None) -> Forecast:
    """Return the forecast, using live providers when FORECAST_MODE=live.

    If live providers fail (no internet, rate limits), this falls back to the
    deterministic stub forecast.
    """
    now = now or datetime.now(timezone.utc)
    mode = (settings.forecast_mode or "stub").lower().strip()
    if mode == "live":
        try:
            return await generate_live_forecast(lat, lon, now=now)
        except Exception:
            # Fail-open: keep the app usable offline.
            return generate_stub_forecast(lat, lon, now=now)
    return generate_stub_forecast(lat, lon, now=now)
