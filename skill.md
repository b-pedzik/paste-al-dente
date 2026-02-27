# paste-al-dente Skill

You have access to a pastebin at `PASTE_AL_DENTE_URL` (default: `https://aldente.tojest.dev`).
Use it to share text, code, or markdown with users via a URL.

## When to use

- User says "paste this", "share this code", "put this on pastebin", "wrzuć na pastebin"
- You need to share a large output that's too long for chat
- You want to give the user a persistent link to code/text

## Create a paste

```bash
curl -s -X POST $PASTE_AL_DENTE_URL/api/paste \
  -H "Content-Type: application/json" \
  -d '{
    "content": "<text>",
    "lang": "<language>",
    "format": "<text|markdown>",
    "title": "<optional title>",
    "filename": "<optional filename>",
    "expire": "<5min|1hour|1day|1week|1month|never>",
    "password": "<optional password>"
  }'
```

| Field      | Required | Default     | Description                                              |
| ---------- | -------- | ----------- | -------------------------------------------------------- |
| `content`  | yes      | —           | Paste content (max 1MB)                                  |
| `lang`     | no       | `plaintext` | Language for syntax highlighting                         |
| `filename` | no       | —           | Download filename; sets `Content-Disposition` on `/raw/` |
| `title`    | no       | —           | Display title in web view                                |
| `format`   | no       | `text`      | `text` or `markdown` (markdown gets rendered preview)    |
| `expire`   | no       | `1week`     | `5min` `1hour` `1day` `1week` `1month` `never`           |
| `password` | no       | —           | Encrypts content (AES-256-GCM)                           |

Response:

```json
{
	"id": "abc12345",
	"url": "$PASTE_AL_DENTE_URL/abc12345",
	"raw": "$PASTE_AL_DENTE_URL/raw/abc12345",
	"delete_token": "...",
	"encrypted": false,
	"expires_at": "2026-03-06T10:00:00.000Z"
}
```

If `password` is set, `url` and `raw` include `?password=...` for direct access.
Give the user `url` for the browser view, `raw` for direct text access.

When `filename` is set, the `/raw/` endpoint includes a `Content-Disposition: attachment` header — browsers will download the file with the given name instead of displaying it inline.

## Read a paste

```bash
# Raw text (best for AI reading)
curl -s $PASTE_AL_DENTE_URL/raw/<id>

# Password-protected
curl -s "$PASTE_AL_DENTE_URL/raw/<id>?password=<password>"

# JSON with metadata
curl -s $PASTE_AL_DENTE_URL/api/paste/<id>
curl -s "$PASTE_AL_DENTE_URL/api/paste/<id>?password=<password>"
# → includes "rendered" field (HTML) when format=markdown
```

## Delete a paste

```bash
curl -s -X DELETE "$PASTE_AL_DENTE_URL/api/paste/<id>?token=<delete_token>"
```

## Language hints

Use standard language identifiers for `lang`:
`python`, `typescript`, `javascript`, `bash`, `rust`, `go`, `json`, `yaml`, `sql`, `markdown`, `plaintext`

For markdown content, set `"format": "markdown"` — the web view renders it with a Raw/Preview toggle.

## Expiry defaults

Default is `1week`. Use `never` for persistent pastes, `5min` for ephemeral ones.

## Limits

- Max content size: 1MB
- No auth required
- Pastes are public unless password-protected
- Rate limit: 10 creates/min, 30 decrypt attempts/min per IP
