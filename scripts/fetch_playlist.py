#!/usr/bin/env python3
"""
fetch_playlist.py
Fetches all configured playlists and appends one snapshot per playlist to
data/snapshots.jsonl. Runs via GitHub Actions on a schedule.

Required environment variables (set as GitHub Actions Secrets):
  SPOTIFY_CLIENT_ID
  SPOTIFY_CLIENT_SECRET
  SPOTIFY_REFRESH_TOKEN

A profile may instead set ``refresh_token_secret`` in data/profiles.json to
the name of a different environment variable holding its refresh token.
"""

from __future__ import annotations

import json
import os
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import requests

# ─── Paths ───────────────────────────────────────────────────────────────────

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
PROFILES_FILE = DATA_DIR / "profiles.json"
SNAPSHOTS_FILE = DATA_DIR / "snapshots.jsonl"

# ─── HTTP retry config ───────────────────────────────────────────────────────

RETRYABLE_STATUS = {429, 500, 502, 503, 504}
SKIPPABLE_STATUS = {403, 404}
MAX_ATTEMPTS = 4


def _retry_delay(attempt: int, response=None) -> float:
    """Seconds to wait before retrying; honours Retry-After when present."""
    if response is not None:
        retry_after = response.headers.get("Retry-After")
        if retry_after:
            try:
                return min(max(float(retry_after), 0.0), 60.0)
            except ValueError:
                pass
    return float(2 ** attempt)


def request_with_retry(
    session,
    method: str,
    url: str,
    max_attempts: int = MAX_ATTEMPTS,
    sleep=time.sleep,
    **kwargs,
):
    """Send a request, retrying 429/5xx responses with backoff."""
    response = None
    for attempt in range(max_attempts):
        response = session.request(method, url, **kwargs)
        if response.status_code in RETRYABLE_STATUS and attempt < max_attempts - 1:
            sleep(_retry_delay(attempt, response))
            continue
        return response
    return response


# ─── Config helpers ──────────────────────────────────────────────────────────


def parse_profiles(data) -> list[dict]:
    """Accept the documented {"profiles": [...]} object (or a bare list)."""
    if isinstance(data, dict):
        profiles = data.get("profiles")
    else:
        profiles = data
    if not isinstance(profiles, list):
        raise ValueError("data/profiles.json must contain a 'profiles' list")
    return profiles


def load_profiles(path=None) -> list[dict]:
    path = Path(path or PROFILES_FILE)
    if not path.exists():
        raise FileNotFoundError(f"profiles.json not found at {path}")
    return parse_profiles(json.loads(path.read_text(encoding="utf-8")))


def resolve_refresh_token(profile: dict, env) -> str:
    """Look up a profile's refresh token via its secret name (default shared)."""
    secret_name = profile.get("refresh_token_secret") or "SPOTIFY_REFRESH_TOKEN"
    token = env.get(secret_name)
    if not token:
        raise KeyError(
            f"Missing environment variable {secret_name!r} "
            f"for profile {profile.get('id')!r}"
        )
    return token


def normalize_playlist_id(playlist_id: str) -> str:
    """Extract the bare Spotify playlist ID from a URI, URL, or bare ID."""
    value = (playlist_id or "").strip()
    if "/playlist/" in value:
        value = value.split("/playlist/", 1)[1]
    value = value.split("?", 1)[0].split("/", 1)[0]
    if ":" in value:
        value = value.split(":")[-1]
    return value


# ─── Spotify API ─────────────────────────────────────────────────────────────


def extract_track(track) -> dict | None:
    """Normalize one track object; return None for local/missing/non-track items."""
    if not isinstance(track, dict):
        return None
    if track.get("type") not in (None, "track"):
        return None
    track_id = track.get("id")
    if not track_id:
        return None  # local files or unavailable tracks have no usable id
    artists = track.get("artists") or []
    album = track.get("album") or {}
    return {
        "id": track_id,
        "title": track.get("name") or "",
        "artist": ", ".join(
            a.get("name", "") for a in artists if isinstance(a, dict)
        ),
        "album": album.get("name") or "",
        "duration_ms": track.get("duration_ms") or 0,
    }


def extract_tracks(page: dict) -> list[dict]:
    """Extract tracks from one /playlists/{id}/items page (item or legacy track)."""
    tracks = []
    for entry in page.get("items") or []:
        if not isinstance(entry, dict):
            continue
        track = entry.get("item") or entry.get("track")
        parsed = extract_track(track)
        if parsed:
            tracks.append(parsed)
    return tracks


class SpotifyClient:
    TOKEN_URL = "https://accounts.spotify.com/api/token"
    API_BASE = "https://api.spotify.com/v1"

    def __init__(self, client_id: str, client_secret: str, refresh_token: str, session=None):
        self.client_id = client_id
        self.client_secret = client_secret
        self.refresh_token = refresh_token
        self.session = session or requests.Session()
        self.access_token = None

    def authenticate(self) -> str:
        """Exchange the refresh token for a short-lived access token."""
        resp = self.session.post(
            self.TOKEN_URL,
            data={
                "grant_type": "refresh_token",
                "refresh_token": self.refresh_token,
            },
            auth=(self.client_id, self.client_secret),
        )
        resp.raise_for_status()
        self.access_token = resp.json()["access_token"]
        return self.access_token

    def _get(self, url: str, params=None):
        """GET with retry on 429/5xx and one token refresh on 401."""
        resp = None
        for auth_attempt in range(2):
            resp = request_with_retry(
                self.session,
                "GET",
                url,
                headers={"Authorization": f"Bearer {self.access_token}"},
                params=params,
            )
            if resp.status_code == 401 and auth_attempt == 0:
                self.authenticate()
                continue
            return resp
        return resp

    def get_playlist_tracks(self, playlist_id: str) -> list[dict]:
        """Fetch all tracks in a playlist, following Spotify pagination."""
        pid = normalize_playlist_id(playlist_id)
        url = f"{self.API_BASE}/playlists/{pid}/items"
        params = {"limit": 100}
        tracks = []
        while url:
            resp = self._get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
            params = None  # next URLs are already fully formed
            tracks.extend(extract_tracks(data))
            url = data.get("next")
        return tracks


# ─── Snapshot helpers ────────────────────────────────────────────────────────


def build_snapshot(profile_id: str, playlist: dict, tracks: list[dict],
                   now=None, date: str | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    return {
        "id": str(uuid.uuid4()),
        "profile_id": profile_id,
        "playlist_id": playlist["id"],
        "playlist_name": playlist.get("name") or playlist["id"],
        "date": date or now.strftime("%Y-%m-%d"),
        "fetched_at": now.replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "tracks": tracks,
    }


def snapshot_key(snapshot: dict) -> tuple:
    """Identity used for per-day idempotency."""
    return (
        snapshot.get("profile_id"),
        snapshot.get("playlist_id"),
        snapshot.get("date"),
    )


def read_existing_keys(path=None) -> set:
    path = Path(path or SNAPSHOTS_FILE)
    if not path.exists():
        return set()
    keys = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            keys.add(snapshot_key(json.loads(line)))
        except json.JSONDecodeError:
            continue
    return keys


def append_snapshot(path, snapshot: dict) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(snapshot, ensure_ascii=False) + "\n")


# ─── Main ────────────────────────────────────────────────────────────────────


def main() -> int:
    env = os.environ
    print("── Sonoflux: fetch run ──────────────────────────────")

    try:
        client_id = env["SPOTIFY_CLIENT_ID"]
        client_secret = env["SPOTIFY_CLIENT_SECRET"]
    except KeyError as exc:
        print(f"✗ Missing required environment variable: {exc.args[0]}")
        return 1

    try:
        profiles = load_profiles()
    except (FileNotFoundError, ValueError, json.JSONDecodeError) as exc:
        print(f"✗ Could not load profiles: {exc}")
        return 1

    existing = read_existing_keys()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    pending: list[dict] = []
    clients: dict[str, SpotifyClient] = {}
    skipped = 0
    failures = 0

    for profile in profiles:
        profile_id = profile.get("id")
        print(f"\nProfile: {profile.get('name', profile_id)} ({profile_id})")
        for playlist in profile.get("playlists", []):
            playlist_id = playlist.get("id")
            playlist_label = playlist.get("name") or playlist_id
            if not profile_id or not playlist_id:
                print("  ✗ Skipping malformed playlist entry (missing profile/playlist id)")
                failures += 1
                continue

            key = (profile_id, playlist_id, today)
            if key in existing:
                print(f"  ↷ {playlist_label}: snapshot for {today} already exists — skipping")
                skipped += 1
                continue

            print(f"  Fetching: {playlist_label} ({playlist_id})")
            try:
                refresh_token = resolve_refresh_token(profile, env)
                client = clients.get(refresh_token)
                if client is None:
                    client = SpotifyClient(client_id, client_secret, refresh_token)
                    client.authenticate()
                    clients[refresh_token] = client
                tracks = client.get_playlist_tracks(playlist_id)
                pending.append(build_snapshot(profile_id, playlist, tracks))
                existing.add(key)
            except requests.HTTPError as exc:
                status = exc.response.status_code if exc.response is not None else None
                if status in SKIPPABLE_STATUS:
                    print(f"  ⚠ Skipping {playlist_id}: HTTP {status} (inaccessible — check ID/privacy)")
                    skipped += 1
                else:
                    print(f"  ✗ HTTP error for {playlist_id}: {exc}")
                    failures += 1
            except (KeyError, ValueError, requests.RequestException) as exc:
                print(f"  ✗ Error for {playlist_id}: {exc}")
                failures += 1
            except Exception as exc:  # keep processing other playlists
                print(f"  ✗ Error for {playlist_id}: {exc}")
                failures += 1

    if failures:
        print(f"\n── Failed: {failures} playlist(s) could not be fetched; nothing written ──")
        return 1

    for snapshot in pending:
        append_snapshot(SNAPSHOTS_FILE, snapshot)
        print(
            f"  ✓ Appended snapshot {snapshot['id']} "
            f"({len(snapshot['tracks'])} tracks) for {snapshot['playlist_name']}"
        )

    print(f"\n── Done. {len(pending)} snapshot(s) written, {skipped} skipped ──")
    return 0


if __name__ == "__main__":
    sys.exit(main())
