import fs from 'node:fs';
import path from 'node:path';
import * as simpleIcons from 'simple-icons';

const config = JSON.parse(fs.readFileSync('profile/config.json', 'utf8'));
const cardsDir = path.join('profile', 'cards');
fs.mkdirSync(cardsDir, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function getIconSvgPath(slug) {
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1).toLowerCase();
  const icon = Object.values(simpleIcons).find((i) => i.slug === slug) || simpleIcons[key];
  return icon ? icon.path : 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5';
}

function wrapSvg(w, h, mode, body) {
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
  </style>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
  ${body}
</svg>`;
}

function generate() {
  for (const mode of ['light', 'dark']) {
    const t = config.theme[mode];

    // 1. Header Card (1280x280)
    let bar = '';
    for (let i = 0; i < 28; i++) {
      const color = t.squares[Math.min(4, 1 + (i % 4))];
      bar += `<rect class="sq" x="${64 + i * 24}" y="142" width="18" height="10" rx="2" fill="${color}" style="animation-delay:${(0.2 + i * 0.03).toFixed(2)}s"/>`;
    }
    const headerBody = `
      <text class="ln" x="64" y="114" font-size="58" font-weight="800" fill="${t.squares[4]}" style="animation-delay:0.1s">${esc(config.fullName || 'Shivankar Wadhera')}</text>
      ${bar}
      <text class="ln" x="64" y="200" font-size="22" font-weight="700" fill="${t.text}" style="animation-delay:0.4s">${esc(config.role)}</text>
      <text class="ln" x="64" y="236" font-size="16" fill="${t.muted}" style="animation-delay:0.6s">${esc(config.location)}  •  @${esc(config.username)}</text>
    `;
    fs.writeFileSync(path.join(cardsDir, `header-${mode}.svg`), wrapSvg(1280, 280, mode, headerBody));

    // 2. Stack Card (1280x290, 6x2 grid)
    let stackBody = `<text x="48" y="46" font-size="16" font-weight="700" fill="${t.squares[4]}">STACK &amp; TOOLS</text>`;
    config.stack.forEach((tool, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = 48 + col * 200;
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

    // 3. Links Buttons (620x74)
    config.links.forEach((l, idx) => {
      const iconPath = getIconSvgPath(l.slug);
      const body = `
        <g transform="translate(210, 25) scale(1.0)">
          <path d="${iconPath}" fill="${t.squares[4]}"/>
        </g>
        <text x="250" y="43" font-size="18" font-weight="700" fill="${t.text}">${esc(l.name)}</text>
      `;
      fs.writeFileSync(path.join(cardsDir, `link-${idx}-${mode}.svg`), wrapSvg(620, 74, mode, body));
    });

    // 4. Footer Card (1280x96)
    let fbar = '';
    for (let i = 0; i < 24; i++) {
      fbar += `<rect class="sq" x="${290 + i * 22}" y="38" width="16" height="16" rx="3" fill="${t.squares[Math.min(4, 1 + (i % 4))]}" style="animation-delay:${(i * 0.08).toFixed(2)}s"/>`;
    }
    const footerBody = `
      <text x="48" y="52" font-size="15" font-weight="700" fill="${t.text}">$ git push origin main</text>
      ${fbar}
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

${pic('stack', 'Tech stack and tools', '100%')}

${config.links.map((l, i) => `<a href="${l.url}">${pic(`link-${i}`, l.name, '48%')}</a>`).join('\n')}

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
const links = ${JSON.stringify(config.links.map((l, i) => ({ id: `link-${i}`, url: l.url })))};
function render(){
  const m = document.body.className;
  document.getElementById('app').innerHTML = \`
    <img src="profile/cards/header-\${m}.svg" width="100%">
    <img src="profile/cards/stack-\${m}.svg" width="100%">
    <div class="row">\${links.map(l => \`<a href="\${l.url}" target="_blank" rel="noopener" style="width:48%;display:inline-block"><img src="profile/cards/\${l.id}-\${m}.svg" width="100%"></a>\`).join('')}</div>
    <img src="profile/cards/footer-\${m}.svg" width="100%">
  \`;
}
render();
</script></body></html>`;
  fs.writeFileSync('preview.html', preview);
  console.log('Generated minimal SVG cards, README.md, and preview.html');
}

generate();