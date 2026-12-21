# Data & snapshots

## What a snapshot represents

A snapshot records the tracks in one playlist on one UTC date. Field names and shapes are defined by the fetch script and visible in `data/snapshots.jsonl`; treat the scripts as the source of truth.

- **Unordered set semantics:** a playlist is compared as a set of track IDs. Reordering does not appear as a change, and duplicate entries of the same track count once.
- **Track identity:** the Spotify track ID. Remasters or relinked tracks may appear as a removal plus an addition. Local files and unavailable tracks are skipped.
- **`date` vs `fetched_at`:** `date` is the snapshot day (UTC); `fetched_at` is the exact fetch time.

## Idempotency

The fetch script skips a playlist if a snapshot for that profile, playlist, and UTC date already exists. Re-running the workflow on the same day does not create duplicates. On a new scheduled run, a snapshot is appended even if the playlist's tracks are unchanged (with a new snapshot ID and fetch time), so it still counts as a week for streaks.

Snapshots are sorted by date in the frontend, so historical entries can be inserted out of order.

## Historical imports

Use `scripts/import_snapshot.py` to backfill a snapshot without editing `data/profiles.json` by hand. See `--help` for all flags.

```bash
python scripts/import_snapshot.py spotify:playlist:TARGET_ID \
  --profile alex --date 2025-01-15
```

If the tracks live in an old copy of the playlist (a different playlist ID), fetch from the copy while attributing the snapshot to the configured target:

```bash
python scripts/import_snapshot.py spotify:playlist:TARGET_ID \
  --profile alex --date 2025-01-15 \
  --source spotify:playlist:OLD_COPY_ID
```

The script validates dates, rejects future dates, refuses duplicate profile/playlist/date entries unless `--force` is passed (which replaces that entry), and uses the same Spotify credentials as the fetch script.

## Size

Snapshots include full track metadata. A 100-track playlist produces roughly 8–10 KB per weekly snapshot, or about 0.5 MB per year per playlist. That is fine at personal scale; if the file becomes multi-MB, reduce cadence or add compaction.
