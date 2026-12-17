import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';

const config = JSON.parse(fs.readFileSync('profile/config.json', 'utf8'));
const dataPath = 'profile/data/github.json';
const hasData = fs.existsSync(dataPath);
const gh = hasData ? JSON.parse(fs.readFileSync(dataPath, 'utf8')) : {
  sample: true,
  stats: { commits: 412, prs: 28, issues: 15, stars: 19, repos: 14, followers: 12 },
  languages: [
    { name: 'Python', pct: 34 },
    { name: 'TypeScript', pct: 26 },
    { name: 'JavaScript', pct: 18 },
    { name: 'Java', pct: 12 },
    { name: 'Shell', pct: 6 },
    { name: 'Other', pct: 4 }
  ],
  calendar: {
    totalContributions: 620,
    weeks: Array.from({ length: 52 }, (_, w) => ({
      contributionDays: Array.from({ length: 7 }, (_, d) => ({
        date: `2026-W${w + 1}-${d}`,
        contributionCount: (w * 7 + d) % 5,
        contributionLevel: 'FIRST_QUARTILE'
      }))
    }))
  }
};

const cardsDir = path.join('profile', 'cards');
fs.mkdirSync(cardsDir, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 7);

const FONT = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  D: ['11100','10010','10001','10001','10001','10010','11100'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01110','10001','10000','10111','10001','10001','01110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000']
};

function getIconSvgPath(slug) {
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1).toLowerCase();
  const icon = Object.values(simpleIcons).find((i) => i.slug === slug) || simpleIcons[key];
  return icon ? icon.path : 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5';
}

async function getAvatarGrid() {
  const avatarPath = 'profile/avatar.jpg';
  if (!fs.existsSync(avatarPath)) {
    return Array.from({ length: 40 }, (_, y) =>
      Array.from({ length: 40 }, (_, x) => {
        const dx = x - 20, dy = y - 20;
        const d = Math.sqrt(dx * dx + dy * dy);
        return d < 14 ? (d < 8 ? 4 : 2) : 0;
      })
    );
  }
  const { data } = await sharp(avatarPath)
    .resize(40, 40, { fit: 'cover', position: 'attention' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let y = 0; y < 40; y++) {
    const row = [];
    for (let x = 0; x < 40; x++) {
      const val = data[y * 40 + x];
      const level = val > 220 ? 0 : Math.min(4, Math.floor(((255 - val) / 255) * 5));
      row.push(level);
    }
    grid.push(row);
  }
  return grid;
}

function wrapSvg(w, h, mode, body, extraCss = '') {
  const t = config.theme[mode];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <style>
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    @keyframes pop {
      0%, 10% { opacity: 0; transform: scale(0.6); }
      18%, 85% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0; transform: scale(0.6); }
    }
    @keyframes fadeLine {
      0%, 8% { opacity: 0; transform: translateY(6px); }
      18%, 86% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(6px); }
    }
    .sq { transform-box: fill-box; transform-origin: center; animation: pop 12s infinite ease-out both; }
    .ln { animation: fadeLine 12s infinite ease-out both; }
    @media (prefers-reduced-motion: reduce) {
      .sq, .ln { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${extraCss}
  </style>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
  ${body}
</svg>`;
}

const sampleBadge = (x, y, t) =>
  gh.sample ? `<text x="${x}" y="${y}" font-size="11" fill="${t.muted}" text-anchor="end">Sample data</text>` : '';

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  let longest = 0, curr = 0, temp = 0, longestStart = '', longestEnd = '', tempStart = '';
  for (const d of days) {
    if (d.contributionCount > 0) {
      if (temp === 0) tempStart = d.date;
      temp++;
      if (temp > longest) { longest = temp; longestStart = tempStart; longestEnd = d.date; }
    } else {
      temp = 0;
    }
  }
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) curr++;
    else if (i < days.length - 1) break;
  }
  return { longest, curr, longestStart, longestEnd, total: gh.calendar.totalContributions };
}

async function generate() {
  const avatarGrid = await getAvatarGrid();
  const streak = computeStreaks(gh.calendar.weeks);

  for (const mode of ['light', 'dark']) {
    const t = config.theme[mode];

    let avatarRects = '';
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const lvl = avatarGrid[y][x];
        const color = t.squares[lvl];
        const delay = ((x + y) * 0.02).toFixed(2);
        avatarRects += `<rect class="sq" x="${48 + x * 8}" y="${50 + y * 8}" width="6.5" height="6.5" rx="1.5" fill="${color}" style="animation-delay:${delay}s"/>`;
      }
    }

    let nameRects = `<text class="ln" x="430" y="165" font-size="60" font-weight="800" fill="${t.squares[4]}" style="animation-delay:0.2s">${esc(config.fullName || 'Shivankar Wadhera')}</text>`;
    for (let i = 0; i < 24; i++) {
      const color = t.squares[Math.min(4, 1 + (i % 4))];
      nameRects += `<rect class="sq" x="${430 + i * 24}" y="190" width="18" height="10" rx="2" fill="${color}" style="animation-delay:${(0.3 + i * 0.04).toFixed(2)}s"/>`;
    }

    const headerBody = `
      ${avatarRects}
      ${nameRects}
      <text class="ln" x="430" y="290" font-size="22" font-weight="700" fill="${t.text}" style="animation-delay:0.5s">${esc(config.role)}</text>
      <text class="ln" x="430" y="330" font-size="16" fill="${t.muted}" style="animation-delay:0.7s">${esc(config.fullName)}  •  ${esc(config.location)}  •  @${esc(config.username)}</text>
      ${sampleBadge(1240, 385, t)}
    `;
    fs.writeFileSync(path.join(cardsDir, `header-${mode}.svg`), wrapSvg(1280, 420, mode, headerBody));

    let aboutLines = `<text x="48" y="48" font-size="16" font-weight="700" fill="${t.squares[4]}">$ git log --graph --oneline -4</text>`;
    config.about.slice(0, 4).forEach((item, i) => {
      const y = 92 + i * 36;
      const delay = (0.2 + i * 0.25).toFixed(2);
      const head = i === 0 ? ` (HEAD -&gt; main)` : '';
      aboutLines += `
        <line x1="60" y1="${y - 20}" x2="60" y2="${y + 8}" stroke="${t.squares[2]}" stroke-width="2"/>
        <circle class="sq" cx="60" cy="${y - 6}" r="5" fill="${t.squares[i === 0 ? 4 : 3]}" style="animation-delay:${delay}s"/>
        <text class="ln" x="84" y="${y}" font-size="15" fill="${t.squares[3]}" style="animation-delay:${delay}s">${hash(item.msg)}</text>
        <text class="ln" x="170" y="${y}" font-size="15" fill="${t.text}" style="animation-delay:${delay}s">${esc(item.msg)}${head}</text>
        <text class="ln" x="1230" y="${y}" font-size="13" fill="${t.muted}" text-anchor="end" style="animation-delay:${delay}s">${esc(item.date)}</text>
      `;
    });
    fs.writeFileSync(path.join(cardsDir, `about-${mode}.svg`), wrapSvg(1280, 240, mode, aboutLines));

    let stackBody = `<text x="48" y="46" font-size="16" font-weight="700" fill="${t.squares[4]}">STACK &amp; TOOLS</text>`;
    config.stack.forEach((tool, i) => {
      const col = i % 6; const row = Math.floor(i / 6); const x = 48 + col * 200;
      const y = 74 + row * 98;
      const delay = (i * 0.08).toFixed(2);
      const iconPath = getIconSvgPath(tool.slug);
      stackBody += `
        <g class="sq" style="animation-delay:${delay}s">
          <rect x="${x}" y="${y}" width="180" height="82" rx="10" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1.5"/>
          <g transform="translate(${x + 78}, ${y + 16}) scale(1.0)">
            <path d="${iconPath}" fill="${t.text}"/>
          </g>
          <text x="${x + 90}" y="${y + 66}" font-size="12" fill="${t.text}" text-anchor="middle">${esc(tool.name)}</text>
        </g>
      `;
    });
    fs.writeFileSync(path.join(cardsDir, `stack-${mode}.svg`), wrapSvg(1280, 290, mode, stackBody));

    const statItems = [
      { label: 'Commits', val: gh.stats.commits },
      { label: 'PRs', val: gh.stats.prs },
      { label: 'Issues', val: gh.stats.issues },
      { label: 'Stars', val: gh.stats.stars },
      { label: 'Repos', val: gh.stats.repos }
    ];
    let statsBody = `<text x="36" y="44" font-size="15" font-weight="700" fill="${t.squares[4]}">STATS</text>${sampleBadge(594, 44, t)}`;
    statItems.forEach((s, i) => {
      const blocks = Math.max(1, Math.min(8, Math.round(Math.log10((s.val || 0) + 1) * 3)));
      const bx = 56 + i * 112;
      for (let b = 0; b < blocks; b++) {
        const by = 216 - b * 18;
        const delay = (i * 0.15 + b * 0.08).toFixed(2);
        statsBody += `<rect class="sq" x="${bx}" y="${by}" width="64" height="14" rx="3" fill="${t.squares[Math.min(4, 1 + Math.floor(b / 2))]}" style="animation-delay:${delay}s"/>`;
      }
      statsBody += `
        <text class="ln" x="${bx + 32}" y="${208 - blocks * 18}" font-size="16" font-weight="700" fill="${t.text}" text-anchor="middle" style="animation-delay:${(i * 0.15 + 0.4).toFixed(2)}s">${s.val}</text>
        <text x="${bx + 32}" y="254" font-size="13" fill="${t.muted}" text-anchor="middle">${s.label}</text>
      `;
    });
    fs.writeFileSync(path.join(cardsDir, `stats-${mode}.svg`), wrapSvg(630, 290, mode, statsBody));

    const cells = [];
    gh.languages.forEach((l, idx) => {
      const shade = Math.max(1, 4 - (idx % 4));
      for (let k = 0; k < l.pct && cells.length < 100; k++) cells.push(shade);
    });
    while (cells.length < 100) cells.push(0);

    let langBody = `<text x="36" y="44" font-size="15" font-weight="700" fill="${t.squares[4]}">LANGUAGES (1 SQ = 1%)</text>${sampleBadge(594, 44, t)}`;
    cells.forEach((lvl, i) => {
      const col = i % 10, row = Math.floor(i / 10);
      const delay = (i * 0.015).toFixed(2);
      langBody += `<rect class="sq" x="${36 + col * 20}" y="${66 + row * 20}" width="16" height="16" rx="3" fill="${t.squares[lvl]}" style="animation-delay:${delay}s"/>`;
    });
    gh.languages.slice(0, 6).forEach((l, i) => {
      const shade = Math.max(1, 4 - (i % 4));
      const ly = 82 + i * 32;
      langBody += `
        <rect x="280" y="${ly - 12}" width="14" height="14" rx="3" fill="${t.squares[shade]}"/>
        <text x="304" y="${ly}" font-size="14" fill="${t.text}">${esc(l.name)}</text>
        <text x="580" y="${ly}" font-size="14" fill="${t.muted}" text-anchor="end">${l.pct}%</text>
      `;
    });
    fs.writeFileSync(path.join(cardsDir, `languages-${mode}.svg`), wrapSvg(630, 290, mode, langBody));

    let streakBody = `<text x="48" y="42" font-size="15" font-weight="700" fill="${t.squares[4]}">CONTRIBUTIONS &amp; STREAK</text>${sampleBadge(1232, 42, t)}`;
    gh.calendar.weeks.slice(-52).forEach((week, w) => {
      week.contributionDays.forEach((d, dayIdx) => {
        const lvl = d.contributionCount === 0 ? 0 : Math.min(4, Math.ceil(d.contributionCount / 2));
        const delay = (w * 0.03).toFixed(2);
        streakBody += `<rect class="sq" x="${48 + w * 16}" y="${66 + dayIdx * 16}" width="12" height="12" rx="2" fill="${t.squares[lvl]}" style="animation-delay:${delay}s"/>`;
      });
    });
    streakBody += `
      <text x="920" y="92" font-size="13" fill="${t.muted}">TOTAL</text>
      <text x="920" y="122" font-size="28" font-weight="700" fill="${t.text}">${streak.total}</text>
      <text x="1060" y="92" font-size="13" fill="${t.muted}">CURRENT STREAK</text>
      <text x="1060" y="122" font-size="28" font-weight="700" fill="${t.squares[4]}">${streak.curr}d</text>
      <text x="920" y="164" font-size="13" fill="${t.muted}">LONGEST STREAK</text>
      <text x="920" y="192" font-size="24" font-weight="700" fill="${t.text}">${streak.longest} days</text>
    `;
    fs.writeFileSync(path.join(cardsDir, `streak-${mode}.svg`), wrapSvg(1280, 230, mode, streakBody));

    fs.writeFileSync(path.join(cardsDir, `projects-title-${mode}.svg`), wrapSvg(1280, 64, mode,
      `<text x="48" y="39" font-size="16" font-weight="700" fill="${t.squares[4]}">FEATURED PROJECTS</text>`
    ));
    config.projects.forEach((p, idx) => {
      const tags = p.tags.map((tag, ti) => {
        const tx = 36 + ti * 110;
        return `<rect x="${tx}" y="138" width="98" height="24" rx="6" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1"/>
                <text x="${tx + 49}" y="154" font-size="11" fill="${t.text}" text-anchor="middle">${esc(tag)}</text>`;
      }).join('');
      const body = `
        <text x="36" y="48" font-size="20" font-weight="700" fill="${t.text}">${esc(p.name)}</text>
        <text x="36" y="84" font-size="14" fill="${t.muted}">${esc(p.description)}</text>
        <circle cx="42" cy="116" r="5" fill="${t.squares[4]}"/>
        <text x="56" y="121" font-size="13" fill="${t.text}">${esc(p.language)}</text>
        ${tags}
      `;
      fs.writeFileSync(path.join(cardsDir, `project-${idx}-${mode}.svg`), wrapSvg(630, 190, mode, body));
    });

    config.links.forEach((l, idx) => {
      const iconPath = getIconSvgPath(l.slug);
      const body = `
        <g transform="translate(36, 25) scale(1.0)">
          <path d="${iconPath}" fill="${t.squares[4]}"/>
        </g>
        <text x="76" y="43" font-size="18" font-weight="700" fill="${t.text}">${esc(l.name)}</text>
      `;
      fs.writeFileSync(path.join(cardsDir, `link-${idx}-${mode}.svg`), wrapSvg(320, 74, mode, body));
    });

    let bar = '';
    for (let i = 0; i < 24; i++) {
      bar += `<rect class="sq" x="${290 + i * 22}" y="38" width="16" height="16" rx="3" fill="${t.squares[Math.min(4, 1 + (i % 4))]}" style="animation-delay:${(i * 0.08).toFixed(2)}s"/>`;
    }
    const footerBody = `
      <text x="48" y="52" font-size="15" font-weight="700" fill="${t.text}">$ git push origin main</text>
      ${bar}
      <text class="ln" x="1232" y="52" font-size="15" fill="${t.squares[4]}" text-anchor="end" style="animation-delay:2.1s">Everything up-to-date</text>
    `;
    fs.writeFileSync(path.join(cardsDir, `footer-${mode}.svg`), wrapSvg(1280, 96, mode, footerBody));
  }

  const pic = (name, alt, width = '100%') => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">
  <img alt="${alt}" src="./profile/cards/${name}-light.svg" width="${width}">
</picture>`;

  const readme = `<div align="center">

${pic('header', 'Header card for Shivankar Wadhera', '100%')}

${pic('about', 'About git log', '100%')}

${pic('stack', 'Tech stack and tools', '100%')}

${pic('stats', 'GitHub stats', '49%')}
${pic('languages', 'Language distribution', '49%')}

${pic('streak', 'Contributions and streak', '100%')}

${pic('projects-title', 'Featured Projects', '100%')}

<a href="${config.projects[0].url}">${pic('project-0', config.projects[0].name, '32%')}</a>
<a href="${config.projects[1].url}">${pic('project-1', config.projects[1].name, '32%')}</a>
<a href="${config.projects[2].url}">${pic('project-2', config.projects[2].name, '32%')}</a>


${config.links.map((l, i) => `<a href="${l.url}">${pic(`link-${i}`, l.name, '31%')}</a>`).join('\n')}

${pic('footer', 'git push origin main footer', '100%')}

</div>
`;
  fs.writeFileSync('README.md', readme);

  const preview = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Profile Preview</title>
<style>body{margin:0;padding:24px;font-family:sans-serif;transition:background .2s}
.wrap{max-width:900px;margin:0 auto} .row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
img{border-radius:12px;margin-bottom:12px} .dark{background:#0d1117;color:#fff} .light{background:#fff;color:#000}
button{padding:8px 16px;margin-bottom:16px;cursor:pointer}</style></head>
<body class="dark"><div class="wrap">
<button onclick="document.body.className=document.body.className==='dark'?'light':'dark';render()">Toggle Dark / Light</button>
<div id="app"></div></div>
<script>
const links = ${JSON.stringify(config.links.map((l, i) => ({ id: `link-${i}`, url: l.url })))}; const projects = ${JSON.stringify(config.projects.map((p, i) => ({ id: `project-${i}`, url: p.url })))};
function render(){
  const m = document.body.className;
  document.getElementById('app').innerHTML = \`
    <img src="profile/cards/header-\${m}.svg" width="100%">
    <img src="profile/cards/about-\${m}.svg" width="100%">
    <img src="profile/cards/stack-\${m}.svg" width="100%">
    <div class="row"><img src="profile/cards/stats-\${m}.svg" width="49%"><img src="profile/cards/languages-\${m}.svg" width="49%"></div>
    <img src="profile/cards/streak-\${m}.svg" width="100%">
    <img src="profile/cards/projects-title-\${m}.svg" width="100%">
    <div class="row">
      <img src="profile/cards/project-0-\${m}.svg" width="49%"><img src="profile/cards/project-1-\${m}.svg" width="49%">
      <img src="profile/cards/project-2-\${m}.svg" width="49%"><img src="profile/cards/project-3-\${m}.svg" width="49%">
    </div>
    <div class="row">\${links.map(l => \`<img src="profile/cards/\${l}-\${m}.svg" width="31%">\`).join('')}</div>
    <img src="profile/cards/footer-\${m}.svg" width="100%">
  \`;
}
render();
</script></body></html>`;
  fs.writeFileSync('preview.html', preview);
  console.log('Generated SVG cards, README.md, and preview.html');
}

generate();
