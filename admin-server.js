// Vanguard Brief — Standalone Local Admin & Scheduler Portal
// Runs locally only (http://localhost:4000). Completely separate from the public viewer site.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PORT = 4000;
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const PIN = cfg.schedulerPin || '1921';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

function extractFacts(body, tags) {
  const sec = body.match(/##\s+In 30 seconds[\s\S]*?(?=\n##\s|\n---|\n!\[|$)/i);
  const bullets = sec
    ? sec[0].split('\n').filter(l => /^[-*]\s+/.test(l.trim())).slice(0, 3)
    : [];
  const icons = ['🛡️', '✈️', '🌐'];
  const parsed = bullets.map((b, idx) => {
    const clean = b.replace(/^[-*]\s+/, '').replace(/\*\*/g, '').trim();
    const colon = clean.indexOf(':');
    if (colon > 0 && colon < 32) {
      return {
        icon: icons[idx % icons.length],
        title: clean.slice(0, colon).trim(),
        sub: clean.slice(colon + 1).trim().slice(0, 46)
      };
    }
    const words = clean.split(/\s+/);
    const shortTitle = words.slice(0, 3).join(' ');
    const rest = words.slice(3).join(' ');
    return {
      icon: icons[idx % icons.length],
      title: shortTitle.slice(0, 24),
      sub: rest.slice(0, 48) || 'Key takeaway'
    };
  });
  while (parsed.length < 3) {
    const i = parsed.length;
    const tag = tags[i] || 'Vanguard Brief';
    parsed.push({ icon: icons[i % icons.length], title: tag, sub: 'Open-source brief' });
  }
  return parsed;
}

function getLivePosts() {
  const today = new Date().toISOString().slice(0, 10);
  if (!fs.existsSync('posts')) return [];
  return fs.readdirSync('posts')
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const raw = fs.readFileSync(path.join('posts', f), 'utf8').replace(/\r\n/g, '\n');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!m) return null;
      const meta = {};
      m[1].split('\n').forEach(l => {
        const i = l.indexOf(':');
        if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      });
      const date = meta.date || f.slice(0, 10);
      const isScheduled = date > today;
      const isDraft = meta.draft === 'true';
      const tags = (meta.tags || '').split(',').map(s => s.trim()).filter(Boolean);
      const slug = f.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');
      const words = m[2].split(/\s+/).length;
      const title = (meta.title || f).replace(/^["']|["']$/g, '');
      const desc = (meta.description || '').replace(/^["']|["']$/g, '');
      const image = meta.image || cfg.defaultImage || '/images/default.png';
      return {
        file: f,
        slug,
        title,
        desc,
        date,
        tags,
        image,
        kicker: meta.social_kicker || (tags[0] ? `${tags[0]} Explained` : 'OSINT Brief'),
        facts: extractFacts(m[2], tags),
        url: `${cfg.url.replace(/\/$/, '')}/posts/${slug}/`,
        draft: isDraft,
        scheduled: isScheduled,
        mins: Math.max(1, Math.round(words / 200)),
        previewUrl: `http://localhost:3000/posts/${slug}/`
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function renderHtml() {
  const posts = getLivePosts();
  const today = new Date().toISOString().slice(0, 10);
  const totalPosts = posts.length;
  const livePosts = posts.filter(p => !p.draft && !p.scheduled);
  const schedPosts = posts.filter(p => p.scheduled);
  const draftPosts = posts.filter(p => p.draft);
  const aviationPosts = posts.filter(p => p.tags.some(t => /aviation|aerospace|aircraft|air force/i.test(t)));
  const militaryPosts = posts.filter(p => p.tags.some(t => /military|defence|navy|army|special forces/i.test(t)));

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>🛡️ Admin &amp; Scheduler Control Center | Vanguard Brief (Port ${PORT})</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛡️</text></svg>">
  <style>
    :root {
      --bg: #0d110e;
      --card: #151c14;
      --card-hover: #192318;
      --text: #ecf0e7;
      --mute: #97a390;
      --acc: #c9a84c;
      --line: #222d20;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    header {
      background: rgba(13, 17, 14, 0.95);
      border-bottom: 1px solid var(--line);
      position: sticky;
      top: 0;
      z-index: 100;
      backdrop-filter: blur(10px);
    }
    .header-inner {
      max-width: 1000px;
      margin: 0 auto;
      padding: 0.9rem 1.25rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }
    .brand-title {
      font-weight: 800;
      font-size: 1.15rem;
      letter-spacing: 0.05em;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .port-badge {
      background: #2a2310;
      color: #f0c642;
      border: 1px solid #b9a44c;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
    }
    .container {
      max-width: 1000px;
      margin: 2rem auto;
      padding: 0 1.25rem;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .stat-card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 1.1rem;
      text-align: center;
    }
    .stat-num {
      font-size: 1.85rem;
      font-weight: 800;
      color: var(--acc);
      line-height: 1.2;
    }
    .stat-lbl {
      font-size: 0.78rem;
      color: var(--mute);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: 0.25rem;
    }
    .filter-bar {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 1.5rem;
    }
    .filter-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
      margin-bottom: 0.75rem;
    }
    .filter-row:last-child { margin-bottom: 0; }
    .filter-label {
      font-size: 0.8rem;
      color: var(--mute);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      min-width: 80px;
    }
    .filter-btn {
      background: #172016;
      border: 1px solid var(--line);
      color: var(--mute);
      padding: 0.45rem 0.85rem;
      border-radius: 999px;
      font-size: 0.82rem;
      cursor: pointer;
      font-weight: 500;
      transition: all .15s ease;
    }
    .filter-btn:hover { color: var(--text); border-color: var(--acc); }
    .filter-btn.active {
      background: var(--acc);
      color: #0d110e;
      border-color: var(--acc);
      font-weight: 700;
    }
    input[type="search"] {
      width: 100%;
      padding: 0.75rem 1rem;
      background: var(--bg);
      border: 1px solid var(--line);
      border-radius: 6px;
      color: var(--text);
      font-size: 0.92rem;
      outline: none;
    }
    input[type="search"]:focus { border-color: var(--acc); }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    th, td {
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--line);
    }
    th {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--mute);
      background: #111710;
    }
    .badge {
      display: inline-block;
      padding: 0.2rem 0.55rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .btn-action {
      background: var(--acc);
      color: #0d110e;
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
      text-decoration: none;
      font-weight: 700;
      font-size: 0.82rem;
      display: inline-block;
      border: none;
      cursor: pointer;
    }
    .btn-action:hover { background: #dfbe65; }
    .btn-rebuild {
      background: #2a2310;
      border: 1px solid #b9a44c;
      color: #f0c642;
      padding: 0.55rem 1.1rem;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 700;
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }
    .btn-rebuild:hover { background: #3c3214; }
    #rebuild-status {
      font-size: 0.85rem;
      margin-left: 0.8rem;
      font-weight: 600;
    }
  </style>
</head>
<body>

  <!-- Auth Lock Screen -->
  <div id="auth-lock" style="display:flex;min-height:100vh;align-items:center;justify-content:center;padding:1.5rem">
    <div class="card" style="text-align:center;max-width:440px;width:100%;border-color:var(--acc);padding:2.5rem 2rem">
      <div style="font-size:2.8rem;margin-bottom:0.6rem">🛡️</div>
      <h2 style="margin:0 0 0.4rem;font-size:1.5rem">Vanguard Brief Admin</h2>
      <p style="color:var(--mute);font-size:0.9rem;margin-bottom:1.8rem">Private Author Control Center running on <strong>http://localhost:${PORT}</strong>. Enter your Admin PIN to unlock.</p>
      <input type="password" id="pin-input" placeholder="Enter Admin PIN" style="width:100%;padding:0.85rem;margin-bottom:1rem;background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:1.2rem;text-align:center;outline:none">
      <button onclick="checkAdminPin()" style="width:100%;padding:0.85rem;background:var(--acc);color:#0d110e;font-weight:700;font-size:1rem;border:none;border-radius:8px;cursor:pointer">Unlock Dashboard</button>
      <p id="pin-err" style="color:#e53e3e;font-size:0.88rem;display:none;margin-top:0.85rem">Incorrect PIN. Please try again.</p>
    </div>
  </div>

  <!-- Main Admin Interface -->
  <div id="admin-content" style="display:none">
    <header>
      <div class="header-inner">
        <div class="brand-title">
          <span>🛡️ Vanguard Brief</span>
          <span class="port-badge">LOCAL PORT :${PORT}</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.75rem">
          <button class="btn-rebuild" onclick="triggerRebuild()">⚙️ Run Rebuild</button>
          <button onclick="logoutAdmin()" style="background:var(--card);border:1px solid var(--line);color:var(--mute);padding:0.5rem 0.9rem;border-radius:6px;cursor:pointer;font-size:0.82rem;font-weight:600">🔒 Lock &amp; Exit</button>
        </div>
      </div>
    </header>

    <div class="container">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;flex-wrap:wrap;gap:1rem">
        <div>
          <h1 style="margin:0;font-size:1.8rem">Author &amp; Scheduler Dashboard</h1>
          <p style="color:var(--mute);margin:0.25rem 0 0;font-size:0.92rem">All private files and controls live strictly on your local machine. Nothing is exposed on the public site.</p>
        </div>
        <div id="rebuild-banner" style="display:none;padding:0.5rem 1rem;border-radius:6px;background:#1c3d23;border:1px solid #2f855a;color:#68d391;font-size:0.88rem"></div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-num">${totalPosts}</div><div class="stat-lbl">Total Posts</div></div>
        <div class="stat-card"><div class="stat-num" style="color:#68d391">${livePosts.length}</div><div class="stat-lbl">Live on Site</div></div>
        <div class="stat-card"><div class="stat-num" style="color:#f0c642">${schedPosts.length}</div><div class="stat-lbl">Scheduled</div></div>
        <div class="stat-card"><div class="stat-num">${aviationPosts.length}</div><div class="stat-lbl">Aviation &amp; Aero</div></div>
        <div class="stat-card"><div class="stat-num">${militaryPosts.length}</div><div class="stat-lbl">Military &amp; Def</div></div>
      </div>

      <!-- Filter Controls -->
      <div class="filter-bar">
        <div class="filter-row">
          <span class="filter-label">Status:</span>
          <button class="filter-btn active" data-status-filter="all">All (${totalPosts})</button>
          <button class="filter-btn" data-status-filter="live">🟢 Live (${livePosts.length})</button>
          <button class="filter-btn" data-status-filter="scheduled">⏳ Scheduled (${schedPosts.length})</button>
          ${draftPosts.length ? `<button class="filter-btn" data-status-filter="draft">📝 Drafts (${draftPosts.length})</button>` : ''}
        </div>
        <div class="filter-row">
          <span class="filter-label">Subtopic:</span>
          <button class="filter-btn active" data-topic-filter="all">All Subtopics</button>
          <button class="filter-btn" data-topic-filter="military">⚔️ Military &amp; Defence</button>
          <button class="filter-btn" data-topic-filter="aviation">✈️ Aviation &amp; Aerospace</button>
          <button class="filter-btn" data-topic-filter="global">🌐 Global Defence</button>
        </div>
        <div style="margin-top:0.75rem">
          <input type="search" id="admin-search" placeholder="🔍 Search posts by title, tag, or filename...">
        </div>
      </div>

      <!-- Posts & Scheduler Table -->
      <div class="card" style="padding:0;overflow-x:auto">
        <table id="admin-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Post Title &amp; Filename</th>
              <th>Target Date</th>
              <th>Read Time</th>
              <th>Subtopics</th>
              <th>Social Kit</th>
            </tr>
          </thead>
          <tbody>
          ${posts.map((p, idx) => {
            const daysLeft = Math.ceil((new Date(p.date) - new Date(today)) / (1000 * 60 * 60 * 24));
            let statusKey = 'live', badge = '';
            if (p.draft) {
              statusKey = 'draft';
              badge = '<span class="badge" style="background:#333;color:#bbb">Draft</span>';
            } else if (p.scheduled) {
              statusKey = 'scheduled';
              badge = `<span class="badge" style="background:#554415;color:#f0c642;border:1px solid #b9a44c">Scheduled (${daysLeft}d left)</span>`;
            } else {
              statusKey = 'live';
              badge = '<span class="badge" style="background:#1c3d23;color:#68d391">Live</span>';
            }

            const tagsHtml = p.tags.map(t => `<span class="badge" style="background:#1a2217;border:1px solid var(--line);color:var(--mute);margin:0.15rem 0.2rem 0 0">#${esc(t)}</span>`).join('');
            return `<tr class="post-row" data-status="${statusKey}" data-tags="${esc(p.tags.join(',').toLowerCase())}">
              <td>${badge}</td>
              <td>
                <strong style="font-size:0.98rem">${esc(p.title)}</strong><br>
                <small style="color:var(--mute);font-family:monospace">posts/${esc(p.file)}</small>
              </td>
              <td><code>${p.date}</code></td>
              <td>${p.mins} min</td>
              <td>${tagsHtml}</td>
              <td><button class="filter-btn" style="white-space:nowrap;border-color:var(--acc);color:var(--acc)" onclick="openSocialKit(${idx})">📱 Social Kit</button></td>
            </tr>`;
          }).join('')}
          </tbody>
        </table>
        <div id="no-match" style="display:none;color:var(--mute);text-align:center;padding:2.5rem 0">No posts match the selected filter.</div>
      </div>

      <!-- Instructions Card -->
      <div class="card" style="background:#121812">
        <h3 style="margin:0 0 0.5rem;color:var(--acc);font-size:1.05rem">Private Author Server Guide</h3>
        <p style="margin:0;font-size:0.88rem;line-height:1.6;color:var(--mute)">
          • <strong>Security:</strong> This portal is completely severed from your GitHub repository dist folder. Visitors browsing your live blog cannot access this dashboard.<br>
          • <strong>Adding a Post:</strong> Create a new <code>.md</code> file in <code>posts/</code> with <code>date: YYYY-MM-DD</code>.<br>
          • <strong>Scheduling:</strong> If the date is set in the future, it is automatically marked Scheduled.<br>
          • <strong>Instant Rebuild:</strong> Click the <strong>"⚙️ Run Rebuild"</strong> button above anytime you make edits to regenerate the public viewer site.
        </p>
      </div>
    </div>
  </div>

  <!-- Social Kit Modal -->
  <div id="social-modal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:500;overflow-y:auto;padding:1.5rem">
    <div style="max-width:1120px;margin:0 auto;background:var(--card);border:1px solid var(--acc);border-radius:12px;padding:1.5rem">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;border-bottom:1px solid var(--line);padding-bottom:0.75rem">
        <div>
          <h2 style="margin:0;font-size:1.25rem;color:var(--acc)">📱 Vanguard Brief Social Card &amp; Caption Studio</h2>
          <small style="color:var(--mute)">Generate 1080×1350 (4:5) or 1080×1080 (1:1) news cards + ready-to-post LinkedIn &amp; Instagram copy</small>
        </div>
        <button onclick="closeSocialKit()" class="filter-btn" style="font-size:0.9rem">✕ Close</button>
      </div>
      <div style="display:grid;grid-template-columns:minmax(280px,430px) 1fr;gap:1.5rem;align-items:start">
        <div style="text-align:center;background:#0a0e0b;padding:1rem;border-radius:8px;border:1px solid var(--line)">
          <canvas id="social-canvas" width="1080" height="1350" style="width:100%;height:auto;border-radius:6px;display:block;margin:0 auto 0.85rem"></canvas>
          <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap">
            <button class="filter-btn active" id="fmt-45" onclick="setCardRatio('4:5')">4:5 Portrait (1080×1350)</button>
            <button class="filter-btn" id="fmt-11" onclick="setCardRatio('1:1')">1:1 Square (1080×1080)</button>
            <button onclick="downloadCardPng()" style="background:var(--acc);color:#0b100d;border:none;padding:0.5rem 1rem;border-radius:6px;font-weight:800;cursor:pointer">⬇️ Download PNG</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.75rem">
          <label style="font-size:0.8rem;color:var(--mute)">Headline
            <input id="sk-title" oninput="renderSocialCard()" style="width:100%;margin-top:0.25rem;padding:0.5rem;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px">
          </label>
          <label style="font-size:0.8rem;color:var(--mute)">Highlight Kicker (Gold Banner)
            <input id="sk-kicker" oninput="renderSocialCard()" style="width:100%;margin-top:0.25rem;padding:0.5rem;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px">
          </label>
          <label style="font-size:0.8rem;color:var(--mute)">2-Line Summary
            <textarea id="sk-desc" rows="2" oninput="renderSocialCard()" style="width:100%;margin-top:0.25rem;padding:0.5rem;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;font-family:inherit"></textarea>
          </label>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem">
            <div style="background:var(--bg);padding:0.5rem;border-radius:6px;border:1px solid var(--line)">
              <input id="sk-f0-i" oninput="renderSocialCard()" placeholder="Icon" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f0-t" oninput="renderSocialCard()" placeholder="Fact 1" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f0-s" oninput="renderSocialCard()" placeholder="Sub 1" style="width:100%;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.75rem">
            </div>
            <div style="background:var(--bg);padding:0.5rem;border-radius:6px;border:1px solid var(--line)">
              <input id="sk-f1-i" oninput="renderSocialCard()" placeholder="Icon" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f1-t" oninput="renderSocialCard()" placeholder="Fact 2" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f1-s" oninput="renderSocialCard()" placeholder="Sub 2" style="width:100%;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.75rem">
            </div>
            <div style="background:var(--bg);padding:0.5rem;border-radius:6px;border:1px solid var(--line)">
              <input id="sk-f2-i" oninput="renderSocialCard()" placeholder="Icon" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f2-t" oninput="renderSocialCard()" placeholder="Fact 3" style="width:100%;margin-bottom:0.25rem;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.8rem">
              <input id="sk-f2-s" oninput="renderSocialCard()" placeholder="Sub 3" style="width:100%;padding:0.3rem;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:4px;font-size:0.75rem">
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem">
              <span style="font-size:0.8rem;color:var(--acc);font-weight:700">💼 LinkedIn Caption (post image + put URL in 1st comment)</span>
              <button class="filter-btn" onclick="copyBox('sk-li-cap')">Copy</button>
            </div>
            <textarea id="sk-li-cap" rows="4" style="width:100%;padding:0.5rem;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;font-family:inherit;font-size:0.82rem"></textarea>
            <div style="display:flex;gap:0.5rem;margin-top:0.3rem;align-items:center">
              <input id="sk-li-cmt" readonly style="flex:1;padding:0.4rem;background:var(--bg);color:var(--mute);border:1px solid var(--line);border-radius:6px;font-size:0.78rem">
              <button class="filter-btn" onclick="copyBox('sk-li-cmt')">Copy 1st Comment</button>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem">
              <span style="font-size:0.8rem;color:var(--acc);font-weight:700">📸 Instagram Caption</span>
              <button class="filter-btn" onclick="copyBox('sk-ig-cap')">Copy</button>
            </div>
            <textarea id="sk-ig-cap" rows="4" style="width:100%;padding:0.5rem;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;font-family:inherit;font-size:0.82rem"></textarea>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const POSTS_DATA = ${JSON.stringify(posts)};
    const LINKS_HUB_URL = ${JSON.stringify(cfg.url.replace(/\/$/, '') + '/links/')};
    let currentPost = null;
    let currentRatio = '4:5';
    let loadedHeroImg = null;

    function openSocialKit(idx) {
      currentPost = POSTS_DATA[idx];
      if (!currentPost) return;
      document.getElementById('sk-title').value = currentPost.title;
      document.getElementById('sk-kicker').value = currentPost.kicker;
      document.getElementById('sk-desc').value = currentPost.desc;
      for (let i = 0; i < 3; i++) {
        const f = currentPost.facts[i] || { icon: '🛡️', title: '', sub: '' };
        document.getElementById('sk-f' + i + '-i').value = f.icon;
        document.getElementById('sk-f' + i + '-t').value = f.title;
        document.getElementById('sk-f' + i + '-s').value = f.sub;
      }
      const tagsLine = currentPost.tags.slice(0, 5).map(t => '#' + t.replace(/[^a-zA-Z0-9]/g, '')).join(' ');
      document.getElementById('sk-li-cap').value =
        currentPost.title + '\\n\\n' + currentPost.desc + '\\n\\nKey takeaways:\\n' +
        currentPost.facts.map(f => '• ' + f.title + ' — ' + f.sub).join('\\n') +
        '\\n\\nFull open-source breakdown in the first comment 👇\\n\\n' + tagsLine + ' #VanguardBrief';
      document.getElementById('sk-li-cmt').value = 'Read the full brief on Vanguard Brief: ' + currentPost.url;
      document.getElementById('sk-ig-cap').value =
        currentPost.title + '\\n\\n' + currentPost.desc +
        '\\n\\n🔗 Read the full open-source brief via the link in bio (' + LINKS_HUB_URL + ')\\n\\n' +
        tagsLine + ' #VanguardBrief #Defence #Aviation #OSINT';

      loadedHeroImg = null;
      if (currentPost.image) {
        const img = new Image();
        img.onload = () => { loadedHeroImg = img; renderSocialCard(); };
        img.onerror = () => { loadedHeroImg = null; renderSocialCard(); };
        img.src = currentPost.image;
      }
      document.getElementById('social-modal').style.display = 'block';
      renderSocialCard();
    }

    function closeSocialKit() {
      document.getElementById('social-modal').style.display = 'none';
    }

    function setCardRatio(r) {
      currentRatio = r;
      document.getElementById('fmt-45').classList.toggle('active', r === '4:5');
      document.getElementById('fmt-11').classList.toggle('active', r === '1:1');
      const c = document.getElementById('social-canvas');
      c.height = (r === '4:5') ? 1350 : 1080;
      renderSocialCard();
    }

    function wrapLines(ctx, text, maxW, maxLines) {
      const words = String(text || '').split(/\\s+/);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = w;
          if (lines.length === maxLines) break;
        } else {
          cur = test;
        }
      }
      if (cur && lines.length < maxLines) lines.push(cur);
      return lines;
    }

    function renderSocialCard() {
      const c = document.getElementById('social-canvas');
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height;
      const isTall = H > 1100;

      // 1. Background dark tactical gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a1424');
      bg.addColorStop(0.55, '#122238');
      bg.addColorStop(1, '#0b100d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Hero Image area (middle band)
      const imgTop = isTall ? 370 : 280;
      const imgH = isTall ? 600 : 470;
      if (loadedHeroImg) {
        const scale = Math.max(W / loadedHeroImg.width, imgH / loadedHeroImg.height);
        const dw = loadedHeroImg.width * scale;
        const dh = loadedHeroImg.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, imgTop, W, imgH);
        ctx.clip();
        ctx.drawImage(loadedHeroImg, (W - dw) / 2, imgTop + (imgH - dh) / 2, dw, dh);
        ctx.restore();
      }
      // Smooth top & bottom fades over hero image
      const topFade = ctx.createLinearGradient(0, imgTop, 0, imgTop + 130);
      topFade.addColorStop(0, '#0e1b2e');
      topFade.addColorStop(1, 'rgba(14,27,46,0)');
      ctx.fillStyle = topFade;
      ctx.fillRect(0, imgTop, W, 130);

      const botFade = ctx.createLinearGradient(0, imgTop + imgH - 110, 0, imgTop + imgH);
      botFade.addColorStop(0, 'rgba(244,246,248,0)');
      botFade.addColorStop(1, '#f4f6f8');
      ctx.fillStyle = botFade;
      ctx.fillRect(0, imgTop + imgH - 110, W, 110);

      // 3. Top-left Brand Ribbon
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(420, 0);
      ctx.lineTo(375, 92);
      ctx.lineTo(0, 92);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0c642';
      ctx.fillRect(0, 92, 379, 6);
      ctx.fillStyle = '#0b100d';
      ctx.textAlign = 'left';
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('🛡️ VANGUARD BRIEF', 26, 56);
      ctx.restore();

      // 4. Headline, Gold Kicker, Summary
      const title = document.getElementById('sk-title').value;
      const kicker = document.getElementById('sk-kicker').value;
      const desc = document.getElementById('sk-desc').value;

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 46px system-ui, -apple-system, sans-serif';
      const tLines = wrapLines(ctx, title, W - 120, 2);
      tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, 165 + i * 54));

      const kickY = 165 + tLines.length * 54 + 6;
      ctx.font = '800 28px system-ui, -apple-system, sans-serif';
      const kw = Math.min(W - 140, Math.max(320, ctx.measureText(kicker).width + 70));
      ctx.fillStyle = '#f0c642';
      ctx.beginPath();
      ctx.roundRect((W - kw) / 2, kickY, kw, 48, 10);
      ctx.fill();
      ctx.fillStyle = '#0b100d';
      ctx.fillText(kicker, W / 2, kickY + 34);

      ctx.fillStyle = '#dce6f2';
      ctx.font = '500 25px system-ui, -apple-system, sans-serif';
      const dLines = wrapLines(ctx, desc, W - 130, 2);
      dLines.forEach((ln, i) => ctx.fillText(ln, W / 2, kickY + 86 + i * 32));

      // 5. Bottom Light Strip + 3 Fact Columns
      const stripY = imgTop + imgH;
      ctx.fillStyle = '#f4f6f8';
      ctx.fillRect(0, stripY, W, H - stripY);

      const colW = W / 3;
      for (let i = 0; i < 3; i++) {
        const cx = colW * i + colW / 2;
        const icon = document.getElementById('sk-f' + i + '-i').value;
        const ft = document.getElementById('sk-f' + i + '-t').value;
        const fs = document.getElementById('sk-f' + i + '-s').value;
        if (i > 0) {
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(colW * i, stripY + 30);
          ctx.lineTo(colW * i, H - 125);
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.font = '46px system-ui, sans-serif';
        ctx.fillText(icon, cx, stripY + (isTall ? 75 : 58));
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 26px system-ui, -apple-system, sans-serif';
        ctx.fillText(ft.slice(0, 22), cx, stripY + (isTall ? 128 : 102));
        ctx.fillStyle = '#475569';
        ctx.font = '500 21px system-ui, -apple-system, sans-serif';
        const sLines = wrapLines(ctx, fs, colW - 44, 2);
        sLines.forEach((ln, j) => ctx.fillText(ln, cx, stripY + (isTall ? 162 : 132) + j * 26));
      }

      // 6. Footer CTA Pill
      const footY = H - 94;
      ctx.fillStyle = '#0b1526';
      ctx.beginPath();
      ctx.roundRect(42, footY, W - 84, 68, 34);
      ctx.fill();
      ctx.strokeStyle = '#f0c642';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f0c642';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Follow Vanguard Brief', 74, footY + 32);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('Defence, aviation & aerospace in simple language', 74, footY + 55);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#f0c642';
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('in LinkedIn  ·  📸 Instagram  ·  🌐 Web', W - 74, footY + 42);
    }

    function downloadCardPng() {
      const c = document.getElementById('social-canvas');
      const a = document.createElement('a');
      a.download = 'vanguard-brief-' + (currentPost ? currentPost.slug : 'card') + '.png';
      a.href = c.toDataURL('image/png');
      a.click();
    }

    function copyBox(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.select();
      navigator.clipboard?.writeText(el.value);
    }

    let activeStatus = 'all', activeTopic = 'all';
    const rows = document.querySelectorAll('#admin-table tbody tr.post-row');
    const searchInput = document.getElementById('admin-search');
    const noMatch = document.getElementById('no-match');

    function filterTable() {
      const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
      let count = 0;
      rows.forEach(r => {
        const s = r.getAttribute('data-status');
        const tags = r.getAttribute('data-tags') || '';
        const txt = r.innerText.toLowerCase();

        let matchStatus = (activeStatus === 'all') || (s === activeStatus);
        let matchTopic = (activeTopic === 'all');
        if (activeTopic === 'military') matchTopic = tags.includes('military') || tags.includes('defence') || tags.includes('navy');
        if (activeTopic === 'aviation') matchTopic = tags.includes('aviation') || tags.includes('aerospace') || tags.includes('aircraft');
        if (activeTopic === 'global') matchTopic = tags.includes('global') || tags.includes('ranks');

        let matchSearch = !q || txt.includes(q);
        let visible = matchStatus && matchTopic && matchSearch;
        r.style.display = visible ? '' : 'none';
        if (visible) count++;
      });
      if (noMatch) noMatch.style.display = (count === 0) ? 'block' : 'none';
    }

    document.querySelectorAll('[data-status-filter]').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-status-filter]').forEach(btn => btn.classList.remove('active'));
        b.classList.add('active');
        activeStatus = b.getAttribute('data-status-filter');
        filterTable();
      });
    });

    document.querySelectorAll('[data-topic-filter]').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-topic-filter]').forEach(btn => btn.classList.remove('active'));
        b.classList.add('active');
        activeTopic = b.getAttribute('data-topic-filter');
        filterTable();
      });
    });

    if (searchInput) searchInput.addEventListener('input', filterTable);

    function checkAdminPin() {
      const val = document.getElementById('pin-input').value;
      if (val === '${PIN}') {
        document.getElementById('auth-lock').style.display = 'none';
        document.getElementById('admin-content').style.display = 'block';
        sessionStorage.setItem('admin_auth', '1');
      } else {
        document.getElementById('pin-err').style.display = 'block';
      }
    }

    function logoutAdmin() {
      sessionStorage.removeItem('admin_auth');
      location.reload();
    }

    document.getElementById('pin-input')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') checkAdminPin();
    });

    if (sessionStorage.getItem('admin_auth') === '1') {
      const lock = document.getElementById('auth-lock');
      const content = document.getElementById('admin-content');
      if (lock) lock.style.display = 'none';
      if (content) content.style.display = 'block';
    }

    async function triggerRebuild() {
      const banner = document.getElementById('rebuild-banner');
      banner.style.display = 'block';
      banner.style.background = '#2a2310';
      banner.style.borderColor = '#b9a44c';
      banner.style.color = '#f0c642';
      banner.innerText = '⚙️ Rebuilding public viewer site...';

      try {
        const res = await fetch('/api/rebuild', { method: 'POST' });
        const data = await res.json();
        if (data.ok) {
          banner.style.background = '#1c3d23';
          banner.style.borderColor = '#2f855a';
          banner.style.color = '#68d391';
          banner.innerText = '✅ ' + data.msg;
          setTimeout(() => { banner.style.display = 'none'; }, 4000);
        } else {
          banner.style.background = '#3b1d1d';
          banner.style.borderColor = '#9b2c2c';
          banner.style.color = '#fc8181';
          banner.innerText = '❌ Rebuild failed: ' + data.msg;
        }
      } catch (err) {
        banner.style.background = '#3b1d1d';
        banner.style.borderColor = '#9b2c2c';
        banner.style.color = '#fc8181';
        banner.innerText = '❌ Request error: ' + err.message;
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname.startsWith('/images/')) {
    const safeRel = path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(__dirname, 'static', safeRel);
    if (filePath.startsWith(path.join(__dirname, 'static')) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
  }

  if (url.pathname === '/api/rebuild' && req.method === 'POST') {
    try {
      execSync('node build.js', { stdio: 'pipe' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, msg: 'Public site rebuilt successfully in dist/!' }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, msg: e.message }));
    }
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(renderHtml());
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n======================================================`);
  console.log(`🛡️ Vanguard Brief Admin Control Center running!`);
  console.log(`🔗 Local Address: http://localhost:${PORT}`);
  console.log(`🔑 Admin PIN    : ${PIN}`);
  console.log(`======================================================\n`);
});
