# Operations & troubleshooting

## Schedule and reruns

The default schedule is every Sunday at 00:00 UTC. Edit the cron expression in `.github/workflows/fetch.yml` to change it.

- Same-day reruns skip playlists that already have a snapshot for today's UTC date.
- On a new day, a new snapshot is appended even when tracks are unchanged.
- If no snapshots are written, the commit step makes no commit.

## Failure behavior

- Temporary Spotify problems (rate limits, server errors) are retried.
- An expired access token is refreshed once mid-run.
- Permanently inaccessible playlists (deleted, wrong ID, private on another account) are skipped with a warning.
- Any other error makes the run fail and writes nothing, so partial data is not committed. Check the Actions log, fix the cause, and re-run.

## Secrets and token renewal

The workflow needs the Spotify secrets described in [Setup](setup.md#3-add-github-secrets), and write access to the repo.

Refresh tokens can stop working (for example after revoking app access or changing your Spotify password). If the workflow starts failing with 401, run `scripts/get_refresh_token.py` again and update the `SPOTIFY_REFRESH_TOKEN` secret.

## Repo permissions

The fetch workflow commits `data/snapshots.jsonl` back to the repo, so it requires `contents: write` (already set in the workflow). If your organisation restricts default permissions, enable **Read and write permissions** under **Settings → Actions → General → Workflow permissions**.

## Troubleshooting

- **401 from the workflow:** refresh token or client credentials are wrong, revoked, or rotated. Re-run the helper and update the secret.
- **Workflow succeeds but nothing committed:** every playlist already had a snapshot for today's UTC date, no playlists are configured, or all configured playlists were skipped as inaccessible.
- **Workflow fails red:** at least one playlist hit an unrecoverable error; nothing was written. Check the log for the playlist ID and HTTP error.
- **Playlist skipped or empty:** confirm it is not private on a different Spotify account than the authenticated one.
- **Frontend shows an error screen:** check `DEMO_MODE` and `GITHUB_RAW_BASE` in `web/src/sonoflux.jsx`. The screen shows the failed URL and HTTP status.
- **Frontend shows demo data:** `DEMO_MODE` is still `true`.
