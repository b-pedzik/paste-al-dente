export function renderIndex(baseUrl: string): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>paste-al-dente — AI-friendly pastebin</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="/style.css">
</head>
<body class="text-gray-300 min-h-screen font-mono flex items-center justify-center" style="background:#0d1117">
  <div class="max-w-2xl w-full px-6 py-12">
    <h1 class="text-2xl font-bold text-white mb-1">paste-al-dente</h1>
    <p class="text-gray-500 mb-10 text-sm">AI-friendly pastebin. No auth. One curl = one paste.</p>

    <div class="space-y-6 text-sm">

      <div>
        <p class="text-xs text-gray-600 uppercase tracking-widest mb-2">Create</p>
        <pre class="rounded border border-gray-800 p-4 overflow-x-auto text-green-400 text-xs" style="background:#161b22"><code>curl -s -X POST ${baseUrl}/api/paste \\
  -H "Content-Type: application/json" \\
  -d '{"content": "hello world", "lang": "plaintext", "expire": "1day"}'</code></pre>
      </div>

      <div>
        <p class="text-xs text-gray-600 uppercase tracking-widest mb-2">Read (raw)</p>
        <pre class="rounded border border-gray-800 p-4 overflow-x-auto text-green-400 text-xs" style="background:#161b22"><code>curl -s ${baseUrl}/raw/&lt;id&gt;</code></pre>
      </div>

      <div>
        <p class="text-xs text-gray-600 uppercase tracking-widest mb-2">Read (JSON)</p>
        <pre class="rounded border border-gray-800 p-4 overflow-x-auto text-green-400 text-xs" style="background:#161b22"><code>curl -s ${baseUrl}/api/paste/&lt;id&gt;</code></pre>
      </div>

      <div>
        <p class="text-xs text-gray-600 uppercase tracking-widest mb-2">Expiry options</p>
        <pre class="rounded border border-gray-800 p-4 overflow-x-auto text-gray-500 text-xs" style="background:#161b22"><code>5min | 1hour | 1day | 1week | 1month | never</code></pre>
      </div>

      <div class="pt-6 border-t border-gray-800 flex gap-6 text-xs text-gray-600">
        <a href="/cli.sh" class="hover:text-gray-400 transition-colors">cli.sh</a>
        <a href="/skill.md" class="hover:text-gray-400 transition-colors">skill.md</a>
        <span>·</span>
        <span>max 1MB · SQLite · Bun + Hono</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}
