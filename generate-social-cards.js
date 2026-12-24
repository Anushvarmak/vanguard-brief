// Vanguard Brief — Social Card Generator (1080x1350 4:5 Portrait Cards + PNG Export Gallery)
// Run: node generate-social-cards.js
const fs = require('fs');
const path = require('path');

const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Word-wrap helper that never cuts off mid-word and caps at maxLines with clean ellipsis if needed
function wrapText(text, maxChars, maxLines) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines) {
    const consumed = lines.join(' ').split(' ').length;
    if (consumed < words.length) {
      lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]+$/, '').slice(0, maxChars - 1) + '…';
    }
  }
  return lines;
}

function parsePosts() {
  return fs.readdirSync('posts')
    .filter(f => f.endsWith('.md'))
    .sort()
    .map(f => {
      const raw = fs.readFileSync(path.join('posts', f), 'utf8').replace(/\r\n/g, '\n');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!m) return null;
      const meta = {};
      m[1].split('\n').forEach(l => {
        const i = l.indexOf(':');
        if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      });
      const body = m[2];
      const bullets = [];
      const bSection = body.match(/## In 30 seconds\s*\n([\s\S]*?)(?:\n---|\n!\[)/);
      if (bSection) {
        for (const line of bSection[1].split('\n')) {
          const bm = line.match(/^-\s+\*\*([^*]+)\*\*\s*(.*)$/);
          if (bm) {
            bullets.push({
              title: bm[1].replace(/:$/, '').trim(),
              text: bm[2].replace(/\*\*/g, '').trim()
            });
          }
          if (bullets.length === 3) break;
        }
      }
      const slug = f.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');
      const tags = (meta.tags || '').split(',').map(s => s.trim()).filter(Boolean);
      const isAviation = tags.some(t => /aviation|aerospace|aircraft|air force/i.test(t));
      const isGlobal = tags.some(t => /global|us|uk|nato|nuclear/i.test(t));
      const badge = isAviation ? 'Aviation Explained' : (isGlobal ? 'Global Defence' : 'Military Explained');
      return {
        file: f,
        slug,
        title: (meta.title || f).replace(/^"|"$/g, ''),
        desc: (meta.description || '').replace(/^"|"$/g, ''),
        date: meta.date || f.slice(0, 10),
        image: meta.image || cfg.defaultImage,
        badge,
        bullets
      };
    })
    .filter(Boolean);
}

function buildCardSvg(post) {
  const titleLines = wrapText(post.title, 34, 2);
  const descLines = wrapText(post.desc, 64, 3);

  // Embed local SVG diagram or image as data URI so PNG export works offline in Canvas
  let embeddedMedia = '';
  const imgRel = post.image.replace(/^\//, '');
  const imgPath = path.join('static', imgRel);
  if (fs.existsSync(imgPath)) {
    const ext = path.extname(imgPath).toLowerCase();
    const mime = ext === '.svg' ? 'image/svg+xml' : (ext === '.png' ? 'image/png' : 'image/jpeg');
    const b64 = fs.readFileSync(imgPath).toString('base64');
    embeddedMedia = `<image href="data:${mime};base64,${b64}" x="60" y="388" width="960" height="540" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const colPositions = [70, 395, 720];
  const bulletSvg = post.bullets.slice(0, 3).map((b, idx) => {
    const x = colPositions[idx];
    const bTitle = wrapText(b.title, 22, 1)[0] || '';
    const bLines = wrapText(b.text, 27, 4);
    return `
    <g transform="translate(${x}, 978)">
      <circle cx="145" cy="18" r="18" fill="#1e293b" stroke="#c9a84c" stroke-width="2"/>
      <text x="145" y="23" fill="#c9a84c" font-family="system-ui, sans-serif" font-size="14" font-weight="800" text-anchor="middle">${idx + 1}</text>
      <text x="145" y="64" fill="#0f172a" font-family="system-ui, sans-serif" font-size="20" font-weight="800" text-anchor="middle">${esc(bTitle)}</text>
      ${bLines.map((ln, li) => `<text x="145" y="${94 + li * 26}" fill="#334155" font-family="system-ui, sans-serif" font-size="17" text-anchor="middle">${esc(ln)}</text>`).join('')}
    </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">
  <rect width="1080" height="1350" fill="#0b1117"/>
  <!-- Top Header Strip -->
  <polygon points="0,0 440,0 400,72 0,72" fill="#f8fafc"/>
  <rect x="0" y="72" width="400" height="5" fill="#c9a84c"/>
  <text x="48" y="45" fill="#0f172a" font-family="system-ui, sans-serif" font-size="24" font-weight="800" letter-spacing="1.5">VANGUARD BRIEF</text>
  <text x="1032" y="44" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="18" font-weight="600" text-anchor="end">${esc(post.date)}</text>

  <!-- Title -->
  ${titleLines.map((ln, i) => `<text x="540" y="${138 + i * 52}" fill="#ffffff" font-family="system-ui, sans-serif" font-size="42" font-weight="800" text-anchor="middle">${esc(ln)}</text>`).join('')}

  <!-- Category Pill -->
  <rect x="370" y="218" width="340" height="44" rx="10" fill="#facc15"/>
  <text x="540" y="247" fill="#0f172a" font-family="system-ui, sans-serif" font-size="22" font-weight="800" text-anchor="middle">${esc(post.badge)}</text>

  <!-- Subtitle / Description (full wrap, no mid-word cut) -->
  ${descLines.map((ln, i) => `<text x="540" y="${296 + i * 29}" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="21" text-anchor="middle">${esc(ln)}</text>`).join('')}

  <!-- Main Visual Frame -->
  <rect x="56" y="384" width="968" height="548" rx="14" fill="#080e14" stroke="#334155" stroke-width="2"/>
  ${embeddedMedia}

  <!-- Light Bottom Summary Section -->
  <rect x="0" y="952" width="1080" height="398" fill="#f1f5f9"/>
  <line x1="370" y1="980" x2="370" y2="1210" stroke="#cbd5e1" stroke-width="1.5"/>
  <line x1="705" y1="980" x2="705" y2="1210" stroke="#cbd5e1" stroke-width="1.5"/>
  ${bulletSvg}

  <!-- Footer CTA Bar -->
  <rect x="44" y="1238" width="992" height="84" rx="14" fill="#0f172a" stroke="#c9a84c" stroke-width="2"/>
  <text x="72" y="1274" fill="#facc15" font-family="system-ui, sans-serif" font-size="22" font-weight="800">Follow Vanguard Brief</text>
  <text x="72" y="1302" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="16">Defence, aviation &amp; aerospace in simple language</text>
  <text x="1008" y="1287" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="18" font-weight="600" text-anchor="end">LinkedIn  ·  Instagram  ·  anushvarmak.github.io/vanguard-brief</text>
</svg>`;
}

const posts = parsePosts();
const outDir = path.join('dist', 'social-cards');
fs.mkdirSync(outDir, { recursive: true });

// Group into batches of 3 blogs
const batches = [];
for (let i = 0; i < posts.length; i += 3) {
  batches.push(posts.slice(i, i + 3));
}

posts.forEach(p => {
  fs.writeFileSync(path.join(outDir, `${p.slug}.svg`), buildCardSvg(p), 'utf8');
});

const galleryHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Vanguard Brief — Social Cards (Batches of 3)</title>
  <style>
    body{margin:0;background:#0b1117;color:#ecf0e7;font:15px/1.5 system-ui,sans-serif;padding:2rem}
    h1,h2{margin:0 0 1rem}
    .batch{margin:2rem 0;padding:1.25rem;border:1px solid #222d20;border-radius:12px;background:#151c14}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1.25rem}
    .item{background:#0d110e;border:1px solid #222d20;border-radius:10px;padding:0.9rem}
    .item img{width:100%;height:auto;border-radius:8px;display:block;margin-bottom:0.75rem}
    button{background:#c9a84c;color:#0d110e;border:none;padding:0.5rem 0.9rem;border-radius:6px;font-weight:700;cursor:pointer}
  </style>
</head>
<body>
  <h1>Vanguard Brief — Social Cards (${posts.length} posts in ${batches.length} batches of 3)</h1>
  ${batches.map((b, bi) => `
  <section class="batch">
    <h2>Batch ${bi + 1} (${b.map(x => x.date).join(' · ')})</h2>
    <div class="grid">
      ${b.map(p => `
      <div class="item">
        <img src="./${p.slug}.svg" alt="${esc(p.title)}">
        <div style="margin-bottom:0.5rem;font-weight:700">${esc(p.title)}</div>
        <button onclick="downloadPng('${p.slug}')">Download PNG (1080×1350)</button>
      </div>`).join('')}
    </div>
  </section>`).join('')}
  <script>
    function downloadPng(slug){
      const img=new Image();
      img.onload=()=>{
        const c=document.createElement('canvas');
        c.width=1080;c.height=1350;
        c.getContext('2d').drawImage(img,0,0,1080,1350);
        const a=document.createElement('a');
        a.download=slug+'-vanguard-brief.png';
        a.href=c.toDataURL('image/png');
        a.click();
      };
      img.src='./'+slug+'.svg';
    }
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(outDir, 'index.html'), galleryHtml, 'utf8');
console.log(`Generated ${posts.length} social cards across ${batches.length} batches of 3 in dist/social-cards/`);
