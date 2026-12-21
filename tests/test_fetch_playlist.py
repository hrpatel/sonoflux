import json
from datetime import datetime, timezone

import pytest

import fetch_playlist as fp


def test_parse_profiles_object_and_list():
    obj = {"profiles": [{"id": "main", "playlists": []}]}
    assert fp.parse_profiles(obj) == obj["profiles"]
    assert fp.parse_profiles(obj["profiles"]) == obj["profiles"]
    with pytest.raises(ValueError):
        fp.parse_profiles({"nope": []})


@pytest.mark.parametrize(
    "raw,expected",
    [
        ("spotify:playlist:abc123", "abc123"),
        ("abc123", "abc123"),
        ("https://open.spotify.com/playlist/abc123?si=xyz", "abc123"),
        ("  spotify:playlist:abc123  ", "abc123"),
    ],
)
def test_normalize_playlist_id(raw, expected):
    assert fp.normalize_playlist_id(raw) == expected


def test_extract_track_new_and_legacy_shapes():
    track = {
        "id": "t1",
        "name": "Song",
        "type": "track",
        "artists": [{"name": "A"}, {"name": "B"}],
        "album": {"name": "Album"},
        "duration_ms": 123000,
    }
    assert fp.extract_track(track) == {
        "id": "t1",
        "title": "Song",
        "artist": "A, B",
        "album": "Album",
        "duration_ms": 123000,
    }
    assert fp.extract_track(None) is None
    assert fp.extract_track({"id": None, "name": "local"}) is None
    assert fp.extract_track({"id": "ep1", "type": "episode", "name": "Pod"}) is None


def test_extract_tracks_supports_item_and_legacy_track_keys():
    page = {
        "items": [
            {"item": {"id": "t1", "name": "One", "type": "track", "artists": []}},
            {"track": {"id": "t2", "name": "Two", "type": "track", "artists": []}},
            {"item": None},
            {"item": {"id": None, "name": "local"}},
        ]
    }
    tracks = fp.extract_tracks(page)
    assert [t["id"] for t in tracks] == ["t1", "t2"]


def test_build_snapshot_fields():
    now = datetime(2025, 5, 9, 12, 30, 45, tzinfo=timezone.utc)
    playlist = {"id": "spotify:playlist:abc", "name": "Main"}
    snap = fp.build_snapshot("main", playlist, [{"id": "t1"}], now=now)
    assert snap["profile_id"] == "main"
    assert snap["playlist_id"] == "spotify:playlist:abc"
    assert snap["playlist_name"] == "Main"
    assert snap["date"] == "2025-05-09"
    assert snap["fetched_at"] == "2025-05-09T12:30:45Z"
    assert snap["tracks"] == [{"id": "t1"}]
    assert snap["id"]

    overridden = fp.build_snapshot("main", playlist, [], now=now, date="2024-01-01")
    assert overridden["date"] == "2024-01-01"


def test_existing_keys_and_append(tmp_path):
    path = tmp_path / "snapshots.jsonl"
    assert fp.read_existing_keys(path) == set()

    snap = fp.build_snapshot("main", {"id": "pl", "name": "P"}, [])
    fp.append_snapshot(path, snap)
    path.write_text(path.read_text() + "not json\n\n", encoding="utf-8")

    keys = fp.read_existing_keys(path)
    assert keys == {("main", "pl", snap["date"])}


def test_resolve_refresh_token():
    env = {"SPOTIFY_REFRESH_TOKEN": "default-token", "SPOTIFY_REFRESH_TOKEN_ALEX": "alex-token"}
    assert fp.resolve_refresh_token({"id": "main"}, env) == "default-token"
    assert (
        fp.resolve_refresh_token(
            {"id": "alex", "refresh_token_secret": "SPOTIFY_REFRESH_TOKEN_ALEX"}, env
        )
        == "alex-token"
    )
    with pytest.raises(KeyError):
        fp.resolve_refresh_token({"id": "sam", "refresh_token_secret": "MISSING"}, env)


class FakeResponse:
    def __init__(self, status_code, headers=None):
        self.status_code = status_code
        self.headers = headers or {}


class FakeSession:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def request(self, method, url, **kwargs):
        self.calls.append((method, url, kwargs))
        return self.responses.pop(0)


def test_request_with_retry_retries_429_with_retry_after():
    session = FakeSession([FakeResponse(429, {"Retry-After": "0.5"}), FakeResponse(200)])
    sleeps = []
    resp = fp.request_with_retry(
        session, "GET", "https://example.test", sleep=sleeps.append
    )
    assert resp.status_code == 200
    assert len(session.calls) == 2
    assert sleeps == [0.5]


def test_request_with_retry_backoff_and_no_retry_on_404():
    session = FakeSession([FakeResponse(500), FakeResponse(503), FakeResponse(200)])
    sleeps = []
    resp = fp.request_with_retry(
        session, "GET", "https://example.test", sleep=sleeps.append
    )
    assert resp.status_code == 200
    assert sleeps == [1.0, 2.0]

    session = FakeSession([FakeResponse(404)])
    sleeps = []
    resp = fp.request_with_retry(
        session, "GET", "https://example.test", sleep=sleeps.append
    )
    assert resp.status_code == 404
    assert sleeps == []
    assert len(session.calls) == 1


def test_invalid_jsonl_lines_are_ignored(tmp_path):
    path = tmp_path / "snapshots.jsonl"
    path.write_text(
        json.dumps(
            {"profile_id": "p", "playlist_id": "pl", "date": "2025-01-01"}
        )
        + "\n{bad\n",
        encoding="utf-8",
    )
    assert fp.read_existing_keys(path) == {("p", "pl", "2025-01-01")}
