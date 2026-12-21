# Sonoflux

Track songs added and removed from Spotify playlists over time. Visualise how musical taste evolves across snapshots — what stayed, what left, what arrived.

A scheduled GitHub Actions workflow fetches playlist tracks from Spotify and appends snapshots to this repo. A static React frontend reads those files directly — no server, no database.

## Quick start

1. [Create a Spotify app and get a refresh token](docs/setup.md#1-spotify-app)
2. [Add the three Spotify secrets to GitHub](docs/setup.md#3-add-github-secrets)
3. [Configure your playlists](docs/setup.md#4-configure-your-playlists)
4. [Run the first fetch](docs/setup.md#5-run-the-first-fetch)
5. [Deploy the frontend and point it at your data](docs/deployment.md)

## Documentation

| Document | Covers |
|---|---|
| [Setup](docs/setup.md) | Spotify app, refresh token, GitHub Secrets, playlist config, first run |
| [Deployment](docs/deployment.md) | Privacy, local frontend, GitHub Pages, Vercel/Netlify, private repos |
| [Data & snapshots](docs/data.md) | What snapshots mean, idempotency, historical imports, size |
| [Operations & troubleshooting](docs/operations.md) | Schedule, failures, token renewal, common problems |
| [Development](docs/development.md) | Running tests and building the frontend |

> **Privacy check before deploying:** a public repo exposes your playlist names and listening history. See [Privacy first](docs/deployment.md#privacy-first).
