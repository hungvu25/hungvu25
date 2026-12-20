import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4173);

function buildPreviewHtml(config) {
  const p = config.projects.slice(0, 4);
  const l = config.links.slice(0, 4);

  const renderColumn = (mode) => `
    <div class="gh-readme gh-${mode}" data-mode="${mode}">
      <div class="gh-readme-bar">
        <span class="gh-filename">README.md · ${mode === 'dark' ? 'GitHub Dark' : 'GitHub Light'} (896px)</span>
        <span class="gh-accent-pill">#8B5CF6 Neon Purple</span>
      </div>
      <div class="gh-body">
        <p><img class="card-img" data-src="/profile/cards/header-${mode}.svg" src="/profile/cards/header-${mode}.svg" alt="Header" style="width:100%"></p>
        <p><img class="card-img" data-src="/profile/cards/about-${mode}.svg" src="/profile/cards/about-${mode}.svg" alt="About" style="width:100%"></p>
        <p><img class="card-img" data-src="/profile/cards/stack-${mode}.svg" src="/profile/cards/stack-${mode}.svg" alt="Stack" style="width:100%"></p>
        <p class="pair-row">
          <img class="card-img" data-src="/profile/cards/stats-${mode}.svg" src="/profile/cards/stats-${mode}.svg" alt="Stats" style="width:49%">
          <img class="card-img" data-src="/profile/cards/languages-${mode}.svg" src="/profile/cards/languages-${mode}.svg" alt="Languages" style="width:49%">
        </p>
        <p><img class="card-img" data-src="/profile/cards/streak-${mode}.svg" src="/profile/cards/streak-${mode}.svg" alt="Streak" style="width:100%"></p>
        <p><img class="card-img" data-src="/profile/cards/projects-heading-${mode}.svg" src="/profile/cards/projects-heading-${mode}.svg" alt="Projects" style="width:100%"></p>
        <p class="pair-row">
          <a href="${p[0].url}" target="_blank" rel="noreferrer" style="width:49%"><img class="card-img" data-src="/profile/cards/project-1-${mode}.svg" src="/profile/cards/project-1-${mode}.svg" alt="${p[0].name}" style="width:100%"></a>
          <a href="${p[1].url}" target="_blank" rel="noreferrer" style="width:49%"><img class="card-img" data-src="/profile/cards/project-2-${mode}.svg" src="/profile/cards/project-2-${mode}.svg" alt="${p[1].name}" style="width:100%"></a>
        </p>
        <p class="pair-row">
          <a href="${p[2].url}" target="_blank" rel="noreferrer" style="width:49%"><img class="card-img" data-src="/profile/cards/project-3-${mode}.svg" src="/profile/cards/project-3-${mode}.svg" alt="${p[2].name}" style="width:100%"></a>
          <a href="${p[3].url}" target="_blank" rel="noreferrer" style="width:49%"><img class="card-img" data-src="/profile/cards/project-4-${mode}.svg" src="/profile/cards/project-4-${mode}.svg" alt="${p[3].name}" style="width:100%"></a>
        </p>
        <p class="links-row">
          ${l
            .map(
              (item, idx) =>
                `<a href="${item.url}" target="_blank" rel="noreferrer" style="width:23.5%"><img class="card-img" data-src="/profile/cards/link-${idx + 1}-${mode}.svg" src="/profile/cards/link-${idx + 1}-${mode}.svg" alt="${item.name}" style="width:100%"></a>`
            )
            .join('')}
        </p>
        <p><img class="card-img" data-src="/profile/cards/footer-${mode}.svg" src="/profile/cards/footer-${mode}.svg" alt="Footer" style="width:100%"></p>
      </div>
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Preview GitHub Profile README — @${config.username}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #090612;
      color: #f4f0ff;
      transition: background 0.25s ease;
    }
    body.view-light { background: #f6f8fa; color: #1f2328; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      background: rgba(13, 9, 22, 0.9);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid #261b3d;
      color: #f6f2ff;
    }
    .toolbar-title {
      font-weight: 700;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      background: #8B5CF6;
      box-shadow: 0 0 10px #8B5CF6;
    }
    .controls {
      display: flex;
      gap: 8px;
    }
    button {
      cursor: pointer;
      border: 1px solid #38285c;
      background: #171029;
      color: #ebe4ff;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      transition: all 0.15s ease;
    }
    button:hover { border-color: #8B5CF6; }
    button.active {
      background: #8B5CF6;
      border-color: #A78BFA;
      color: #ffffff;
    }
    .stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 32px;
      padding: 28px 16px 64px;
    }
    body.view-split .stage {
      flex-direction: row;
      align-items: flex-start;
      justify-content: center;
      flex-wrap: wrap;
    }
    .gh-readme {
      width: 100%;
      max-width: 896px;
      border-radius: 12px;
      overflow: hidden;
    }
    .gh-dark {
      background: #0d1117;
      border: 1px solid #30363d;
      color: #e6edf3;
    }
    .gh-light {
      background: #ffffff;
      border: 1px solid #d0d7de;
      color: #1f2328;
    }
    body.view-dark .gh-light { display: none; }
    body.view-light .gh-dark { display: none; }
    .gh-readme-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 18px;
      font-size: 12.5px;
      font-weight: 600;
      border-bottom: 1px solid rgba(128,128,128,0.2);
    }
    .gh-accent-pill {
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(139, 92, 246, 0.16);
      color: #a78bfa;
    }
    .gh-light .gh-accent-pill { color: #6d28d9; }
    .gh-body {
      padding: 24px 32px;
    }
    .gh-body p {
      margin: 0 0 12px 0;
      text-align: center;
    }
    .gh-body img {
      display: inline-block;
      vertical-align: top;
      height: auto;
    }
    .pair-row, .links-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .links-row {
      justify-content: center;
      gap: 1.5%;
    }
  </style>
</head>
<body class="view-dark">
  <header class="toolbar">
    <div class="toolbar-title">
      <span class="dot"></span>
      <span>GitHub Profile README Preview · @${config.username}</span>
    </div>
    <div class="controls">
      <button type="button" class="active" data-set="view-dark">Dark Mode</button>
      <button type="button" data-set="view-light">Light Mode</button>
      <button type="button" data-set="view-split">Side-by-Side (Dark + Light)</button>
      <button type="button" id="replay-btn">↻ Replay Animation</button>
    </div>
  </header>
  <main class="stage">
    ${renderColumn('dark')}
    ${renderColumn('light')}
  </main>
  <script>
    const btns = document.querySelectorAll('[data-set]');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        document.body.className = btn.dataset.set;
        btns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.getElementById('replay-btn').addEventListener('click', () => {
      const t = Date.now();
      document.querySelectorAll('.card-img').forEach((img) => {
        img.src = img.dataset.src + '?t=' + t;
      });
    });
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/' || urlPath === '/index.html') {
      const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
      const html = buildPreviewHtml(config);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
      const safeName = path.basename(urlPath);
      const svgPath = path.join(__dirname, 'cards', safeName);
      const svg = await fs.readFile(svgPath);
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(svg);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(err.message);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://localhost:${PORT}`);
});
