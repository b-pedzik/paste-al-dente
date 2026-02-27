export interface ViewData {
	id: string;
	title: string | null;
	filename: string | null;
	content: string;
	lang: string;
	format: string;
	renderedHtml: string | null;
	createdAt: number;
	expiresAt: number | null;
	baseUrl: string;
	encrypted: boolean;
	password: string | null;
}

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function formatDate(unix: number): string {
	return new Date(unix * 1000).toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export function renderView(data: ViewData): string {
	const {
		id,
		title,
		filename,
		content,
		lang,
		format,
		renderedHtml,
		createdAt,
		expiresAt,
		baseUrl,
		encrypted,
		password,
	} = data;
	const isMarkdown = format === "markdown" && renderedHtml;
	const displayTitle = title || `paste/${id}`;
	const expiryStr = expiresAt ? formatDate(expiresAt) : "never";
	const pwdSuffix = encrypted && password ? `?password=${encodeURIComponent(password)}` : "";
	const rawUrl = `${baseUrl}/raw/${id}${pwdSuffix}`;

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(displayTitle)} — paste-al-dente</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/prism-tomorrow.min.css">
  <link rel="stylesheet" href="/style.css">
</head>
<body class="text-gray-300 min-h-screen font-mono" style="background:#0d1117">
  <div class="max-w-5xl mx-auto px-4 py-6">

    <div class="flex items-center justify-between mb-4">
      <a href="/" class="text-gray-500 hover:text-gray-300 text-sm transition-colors">paste-al-dente</a>
      <div class="flex gap-2 items-center">
        ${
					isMarkdown
						? `<button id="toggle-btn" onclick="toggleView()"
          class="text-xs px-3 py-1 rounded border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-colors">
          Source
        </button>`
						: ""
				}
        <button onclick="copyContent()" id="copy-btn"
          class="text-xs px-3 py-1 rounded border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-colors">
          Copy
        </button>
        <a href="${rawUrl}"
          class="text-xs px-3 py-1 rounded border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-colors">
          Raw
        </a>
      </div>
    </div>

    <div class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
      <span class="text-gray-300 font-semibold">${escapeHtml(displayTitle)}</span>
      ${filename ? `<span class="text-blue-400">${escapeHtml(filename)}</span>` : ""}
      <span>${escapeHtml(lang)}</span>
      ${encrypted ? `<span class="text-yellow-600">encrypted</span>` : ""}
      <span>created ${formatDate(createdAt)}</span>
      <span>expires ${escapeHtml(expiryStr)}</span>
    </div>

    ${
			isMarkdown
				? `
    <div id="view-rendered" class="md-body text-gray-200 rounded border border-gray-700 p-6" style="background:#161b22">
      ${renderedHtml}
    </div>
    <div id="view-raw" class="hidden">
      <div class="rounded border border-gray-700 overflow-x-auto">
        <pre class="language-markdown"><code class="language-markdown">${escapeHtml(content)}</code></pre>
      </div>
    </div>
    `
				: `
    <div class="rounded border border-gray-700 overflow-x-auto">
      <pre class="language-${escapeHtml(lang)}"><code class="language-${escapeHtml(lang)}">${escapeHtml(content)}</code></pre>
    </div>
    `
		}

  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/prism.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-autodetect.min.js"></script>
  <script>
    const RAW_CONTENT = ${JSON.stringify(content)};
    let showingRaw = false;

    function copyContent() {
      navigator.clipboard.writeText(RAW_CONTENT).then(() => {
        const btn = document.getElementById('copy-btn');
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy', 2000);
      });
    }

    function toggleView() {
      showingRaw = !showingRaw;
      document.getElementById('view-rendered').classList.toggle('hidden', showingRaw);
      document.getElementById('view-raw').classList.toggle('hidden', !showingRaw);
      document.getElementById('toggle-btn').textContent = showingRaw ? 'Preview' : 'Source';
      if (showingRaw) Prism.highlightAll();
    }
  </script>
</body>
</html>`;
}
