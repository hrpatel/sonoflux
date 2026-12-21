import json
from datetime import date

import pytest

import import_snapshot as imp


PROFILES = [
    {
        "id": "main",
        "name": "My Playlists",
        "playlists": [
            {"id": "spotify:playlist:target123", "name": "Main Vibes"},
        ],
    }
]


def test_validate_date():
    today = date(2025, 5, 10)
    assert imp.validate_date("2025-05-09", today=today) == date(2025, 5, 9)
    assert imp.validate_date("2025-05-10", today=today) == date(2025, 5, 10)
    with pytest.raises(ValueError):
        imp.validate_date("not-a-date", today=today)
    with pytest.raises(ValueError):
        imp.validate_date("2025-05-11", today=today)


def test_find_target_matches_uri_and_bare_id():
    profile, playlist = imp.find_target(PROFILES, "main", "target123")
    assert profile["id"] == "main"
    assert playlist["id"] == "spotify:playlist:target123"

    _, playlist2 = imp.find_target(PROFILES, "main", "spotify:playlist:target123")
    assert playlist2["name"] == "Main Vibes"


def test_find_target_errors():
    with pytest.raises(ValueError):
        imp.find_target(PROFILES, "missing", "target123")
    with pytest.raises(ValueError):
        imp.find_target(PROFILES, "main", "unknown")


def test_filter_out_key_removes_only_matching_snapshot():
    lines = [
        json.dumps({"profile_id": "main", "playlist_id": "pl", "date": "2025-01-01"}),
        json.dumps({"profile_id": "main", "playlist_id": "pl", "date": "2025-01-02"}),
        "{corrupt",
    ]
    kept, removed = imp.filter_out_key(lines, "main", "pl", "2025-01-01")
    assert removed == 1
    assert len(kept) == 2
    assert json.loads(kept[0])["date"] == "2025-01-02"
    assert kept[1] == "{corrupt"


def test_write_snapshot_file_appends_line(tmp_path):
    path = tmp_path / "snapshots.jsonl"
    imp.write_snapshot_file(
        path,
        [json.dumps({"a": 1})],
        {"profile_id": "main", "playlist_id": "pl", "date": "2025-01-03"},
    )
    lines = path.read_text(encoding="utf-8").splitlines()
    assert len(lines) == 2
    assert json.loads(lines[1])["date"] == "2025-01-03"


def test_main_rejects_future_date(capsys):
    code = imp.main(
        [
            "target123",
            "--profile",
            "main",
            "--date",
            "2999-01-01",
        ]
    )
    assert code == 1
    assert "future" in capsys.readouterr().err.lower()
