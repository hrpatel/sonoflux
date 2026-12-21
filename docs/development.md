# Development

## Tests

```bash
pip install -r requirements.txt pytest
pytest -q
```

## Frontend build

```bash
cd web
npm ci
npm run build
```

CI (`.github/workflows/ci.yml`) runs both on pushes and pull requests: pytest on Python 3.12 and the Vite build on Node 22.
