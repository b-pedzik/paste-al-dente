# paste-al-dente

> **paste** + **al dente** — a pastebin cooked just right. Minimal, fast, no bloat.

AI-friendly pastebin. No auth. One curl = one paste.

## Run locally

```bash
bun install
bun run dev
# → http://localhost:3000
```

## API

```bash
# Create
curl -s -X POST http://localhost:3000/api/paste \
  -H "Content-Type: application/json" \
  -d '{"content": "print(42)", "lang": "python", "filename": "hello.py", "expire": "1day"}'

# Read (raw) — downloads as hello.py when filename is set
curl -s http://localhost:3000/raw/<id>

# Read (JSON)
curl -s http://localhost:3000/api/paste/<id>
```

| Field      | Type   | Default      | Description                                               |
| ---------- | ------ | ------------ | --------------------------------------------------------- |
| `content`  | string | **required** | Paste content (max 1MB)                                   |
| `lang`     | string | `plaintext`  | Syntax highlighting language                              |
| `filename` | string | –            | Download filename (sets `Content-Disposition` on `/raw/`) |
| `title`    | string | –            | Display title                                             |
| `format`   | string | `text`       | `text` or `markdown`                                      |
| `expire`   | string | `1week`      | `5min` `1hour` `1day` `1week` `1month` `never`            |
| `password` | string | –            | Encrypts content (AES-256-GCM)                            |

## Deploy

```bash
# Docker
docker build -t paste-al-dente .
docker run -p 3000:3000 -v paste-data:/app/data paste-al-dente

# Or rsync to any VPS
rsync -avz --exclude='node_modules' --exclude='data' --exclude='.git' --exclude='.env' \
  ./ user@your-server:/opt/paste-al-dente/
ssh user@your-server "cd /opt/paste-al-dente && bun install && systemctl restart paste-al-dente"
```

## Rate limiting

10 pastes per minute per IP. Returns `429` when exceeded.
