export function renderLocked(id: string, error?: string): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>locked — paste-al-dente</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="/style.css">
</head>
<body class="text-gray-300 min-h-screen font-mono flex items-center justify-center" style="background:#0d1117">
  <div class="w-full max-w-sm px-6">
    <a href="/" class="text-gray-600 hover:text-gray-400 text-sm mb-8 block transition-colors">paste-al-dente</a>
    <div class="rounded border border-gray-700 p-6" style="background:#161b22">
      <p class="text-gray-400 text-sm mb-4">This paste is password protected.</p>
      <form method="GET" action="/${id}">
        <input
          type="password"
          name="password"
          placeholder="Password"
          autofocus
          class="w-full bg-transparent border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-gray-500 mb-3"
        />
        ${error ? `<p class="text-red-400 text-xs mb-3">${error}</p>` : ""}
        <button type="submit"
          class="w-full text-sm px-4 py-2 rounded border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 transition-colors">
          Unlock
        </button>
      </form>
    </div>
  </div>
</body>
</html>`;
}
