# Deployment

## Privacy first

A public repository makes `data/profiles.json` and `data/snapshots.jsonl` publicly readable, including playlist names and listening history. Free GitHub Pages also requires a public repository. If that is not acceptable, use a private repository with Option B below.

## Point the frontend at your data

Edit the configuration at the top of `web/src/sonoflux.jsx`:

- Set `DEMO_MODE` to `false`.
- Set `GITHUB_RAW_BASE` to the directory URL containing `profiles.json` and `snapshots.jsonl`.

The app ships with `DEMO_MODE = true` so it works immediately with sample data. When real loading fails it shows an error screen with the URL it tried.

## Run locally

```bash
cd web
npm install
npm run dev
```

## Option A — Public repo + GitHub Pages

1. For a project site (`https://YOUR_USER.github.io/YOUR_REPO/`), set `base: "/YOUR_REPO_NAME/"` in `web/vite.config.js`.
2. Deploy the build to the `gh-pages` branch:

   ```bash
   cd web
   npm install
   npm install --save-dev gh-pages
   npm run build && npx gh-pages -d dist
   ```

3. In **Settings → Pages**, set the source to the `gh-pages` branch.

Data commits update the live site automatically because the frontend fetches `snapshots.jsonl` from raw GitHub. Redeploy only when frontend code changes.

## Option B — Vercel or Netlify (public or private repo)

Connect the repository with project root `web/`, build command `npm run build`, and output directory `dist`. Both services redeploy automatically on every push, so weekly snapshot commits refresh the site.

For a **private repository**, raw GitHub URLs require authentication. Do not bundle a GitHub token in the frontend — anyone can read it. Instead, add a small serverless proxy that holds a fine-grained, read-only repository token in an environment variable.

Example Vercel function, saved as `web/api/data/[...path].js`:

```js
export default async function handler(req, res) {
  const file = (req.query.path || []).join("/");
  if (!["profiles.json", "snapshots.jsonl"].includes(file)) {
    return res.status(404).end();
  }
  const upstream = await fetch(
    `https://raw.githubusercontent.com/OWNER/REPO/main/data/${file}`,
    { headers: { Authorization: `Bearer ${process.env.GITHUB_READ_TOKEN}` } }
  );
  res.setHeader("Content-Type", file.endsWith(".jsonl") ? "text/plain" : "application/json");
  res.status(upstream.status).send(await upstream.text());
}
```

Add `GITHUB_READ_TOKEN` (fine-grained, **Contents: read-only** on this repository) to the Vercel project's environment variables, then set:

```js
const GITHUB_RAW_BASE = "https://your-site.vercel.app/api/data";
```

Visitors can still view the data through the site, but the token itself is not exposed.
