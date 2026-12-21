# Setup

## 1. Spotify app

1. Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) and log in.
2. Click **Create app** and fill in any name and description.
3. Add `http://localhost:8888/callback` as a **Redirect URI**.
4. Save, then copy the **Client ID** and **Client Secret**.

## 2. Get your refresh token

Run the helper once locally:

```bash
pip install -r requirements.txt
SPOTIFY_CLIENT_ID=your_id SPOTIFY_CLIENT_SECRET=your_secret python scripts/get_refresh_token.py
```

A browser window opens for Spotify login and approval. The script prints a refresh token; copy it for the next step.

The token normally keeps working between runs. If it is revoked or invalidated later, re-run the helper and update the secret — see [Token renewal](operations.md#secrets-and-token-renewal).

## 3. Add GitHub Secrets

In the repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret name | Value |
|---|---|
| `SPOTIFY_CLIENT_ID` | From your Spotify app dashboard |
| `SPOTIFY_CLIENT_SECRET` | From your Spotify app dashboard |
| `SPOTIFY_REFRESH_TOKEN` | Printed by the refresh-token helper |

**Multiple accounts (optional):** add another secret such as `SPOTIFY_REFRESH_TOKEN_ALEX`, expose it in the fetch workflow's `env:` block, and set `"refresh_token_secret": "SPOTIFY_REFRESH_TOKEN_ALEX"` on that profile in `data/profiles.json`.

A refresh token can only read its own account's private and collaborative playlists. Other accounts' public playlists are readable; their private playlists are not. Treat profiles primarily as groupings of playlists within one account.

## 4. Configure your playlists

Edit `data/profiles.json`. Group playlists under profiles; each playlist needs a Spotify playlist ID and a display name.

Find a playlist ID in Spotify: right-click a playlist → **Share** → **Copy link**. The ID is the part after `/playlist/` and before `?`. Full `spotify:playlist:` URIs, bare IDs, and `open.spotify.com` links all work.

## 5. Run the first fetch

Go to **Actions → Sonoflux Snapshot Fetch → Run workflow**. This verifies the setup without waiting for the schedule.

On success, the workflow commits new snapshot lines for your configured playlists. After that it runs weekly on Sunday at 00:00 UTC. Same-day reruns skip playlists that already have a snapshot for that UTC date; see [Data & snapshots](data.md).

To change the schedule, edit the cron expression in `.github/workflows/fetch.yml`. The workflow needs write permission to commit snapshots back; see [Repo permissions](operations.md#repo-permissions).
