#!/usr/bin/env python3
"""
import_snapshot.py — append a historical snapshot for a configured playlist.

Fetches tracks from Spotify and writes one snapshot line to
data/snapshots.jsonl attributed to a playlist configured in
data/profiles.json. Use --source to fetch from a different playlist (for
example an old copy of the same playlist) while attributing the snapshot to
the configured target playlist. profiles.json is never modified.

Requires the same Spotify environment variables as fetch_playlist.py.

Examples:
  python scripts/import_snapshot.py spotify:playlist:37i9dQZF1DXcBWIGoYBM5M \\
      --profile main --date 2025-01-15

  python scripts/import_snapshot.py spotify:playlist:TARGET_ID \\
      --profile main --date 2025-01-15 --source spotify:playlist:OLD_COPY_ID
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import requests

try:
    from fetch_playlist import (
        SNAPSHOTS_FILE,
        SpotifyClient,
        build_snapshot,
        load_profiles,
        normalize_playlist_id,
        read_existing_keys,
        resolve_refresh_token,
        snapshot_key,
    )
except ImportError:  # pragma: no cover - fallback when imported from repo root
    from scripts.fetch_playlist import (  # type: ignore
        SNAPSHOTS_FILE,
        SpotifyClient,
        build_snapshot,
        load_profiles,
        normalize_playlist_id,
        read_existing_keys,
        resolve_refresh_token,
        snapshot_key,
    )


def validate_date(date_str: str, today=None):
    """Parse YYYY-MM-DD and reject future dates."""
    try:
        date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise ValueError(f"Invalid date {date_str!r}; expected YYYY-MM-DD")
    today = today or datetime.now(timezone.utc).date()
    if date > today:
        raise ValueError(f"Date {date_str} is in the future")
    return date


def find_target(profiles: list[dict], profile_id: str, playlist_id: str):
    """Resolve a configured profile + playlist (matching bare IDs or URIs)."""
    profile = next((p for p in profiles if p.get("id") == profile_id), None)
    if profile is None:
        raise ValueError(f"Profile {profile_id!r} not found in profiles.json")
    wanted = normalize_playlist_id(playlist_id)
    playlist = next(
        (
            pl
            for pl in profile.get("playlists", [])
            if normalize_playlist_id(pl.get("id", "")) == wanted
        ),
        None,
    )
    if playlist is None:
        raise ValueError(
            f"Playlist {playlist_id!r} is not configured under profile "
            f"{profile_id!r}; add it to data/profiles.json first"
        )
    return profile, playlist


def read_snapshot_lines(path=None) -> list[str]:
    path = Path(path or SNAPSHOTS_FILE)
    if not path.exists():
        return []
    return [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def filter_out_key(lines: list[str], profile_id: str, playlist_id: str, date: str):
    """Remove existing lines matching (profile_id, playlist_id, date)."""
    kept = []
    removed = 0
    for line in lines:
        try:
            snap = json.loads(line)
        except json.JSONDecodeError:
            kept.append(line)
            continue
        if snapshot_key(snap) == (profile_id, playlist_id, date):
            removed += 1
        else:
            kept.append(line)
    return kept, removed


def write_snapshot_file(path, lines: list[str], snapshot: dict) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    body = "".join(line.rstrip("\n") + "\n" for line in lines)
    body += json.dumps(snapshot, ensure_ascii=False) + "\n"
    path.write_text(body, encoding="utf-8")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Import a historical Spotify playlist snapshot."
    )
    parser.add_argument(
        "playlist_id",
        help="Configured target playlist ID in profiles.json (bare ID or URI)",
    )
    parser.add_argument("--profile", required=True, help="Profile ID from profiles.json")
    parser.add_argument("--date", required=True, help="Snapshot date (YYYY-MM-DD)")
    parser.add_argument(
        "--source",
        help="Optional different playlist ID to fetch tracks from (e.g. an old copy)",
    )
    parser.add_argument("--name", help="Optional display name override for the snapshot")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Replace an existing snapshot for the same profile/playlist/date",
    )
    return parser


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)

    try:
        date = validate_date(args.date)
        profiles = load_profiles()
        profile, playlist = find_target(profiles, args.profile, args.playlist_id)

        target = dict(playlist)
        if args.name:
            target["name"] = args.name

        key = (args.profile, playlist["id"], date.isoformat())
        if key in read_existing_keys() and not args.force:
            raise ValueError(
                f"Snapshot already exists for profile={args.profile!r}, "
                f"playlist={playlist['id']!r}, date={date.isoformat()}; "
                "pass --force to replace it"
            )

        env = os.environ
        client_id = env["SPOTIFY_CLIENT_ID"]
        client_secret = env["SPOTIFY_CLIENT_SECRET"]
        refresh_token = resolve_refresh_token(profile, env)

        client = SpotifyClient(client_id, client_secret, refresh_token)
        client.authenticate()
        source_id = args.source or playlist["id"]
        tracks = client.get_playlist_tracks(source_id)

        snapshot = build_snapshot(
            args.profile, target, tracks, date=date.isoformat()
        )
        lines = read_snapshot_lines()
        if args.force:
            lines, _ = filter_out_key(
                lines, args.profile, playlist["id"], date.isoformat()
            )
        write_snapshot_file(SNAPSHOTS_FILE, lines, snapshot)

        print(
            f"✓ Imported snapshot {snapshot['id']} "
            f"({len(tracks)} tracks) for {args.profile}/{playlist['id']} on {date.isoformat()}"
        )
        return 0
    except (ValueError, KeyError, FileNotFoundError, json.JSONDecodeError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    except requests.RequestException as exc:
        print(f"Error fetching tracks from Spotify: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
