// Redraws the home-screen icons. Run: node make-icon.js  (uses the built-in Playwright browser)
const { chromium } = require('playwright');
const fs = require('fs');

const C = [['#ff6fb5','#ffc6e3','#d23a84'], ['#c7a2ff','#ece0ff','#9068d6'], ['#ffcb47','#fff3b8','#cf8d1c'],
           ['#d6dbe8','#ffffff','#8f97ad'], ['#9a52f0','#cfa6ff','#6a26bf'], ['#ff3d9e','#ff9fd0','#b8126a']];
// 4x4 arrangement of blocks (-1 = empty)
const grid = [
  [ 0, 0, 2,-1],
  [ 1, 0, 2, 2],
  [ 1, 3, 3, 5],
  [ 4, 4, 3, 5]];
function block(x, y, s, c) {
  const [b, l, d] = C[c], e = s * 0.12;
  return `<g transform="translate(${x},${y})">
    <rect width="${s}" height="${s}" rx="${s*0.16}" fill="${d}"/>
    <rect width="${s-e}" height="${s-e}" rx="${s*0.14}" fill="${l}"/>
    <rect x="${e}" y="${e}" width="${s-2*e}" height="${s-2*e}" rx="${s*0.1}" fill="url(#g${c})"/>
    <circle cx="${s*0.3}" cy="${s*0.3}" r="${s*0.09}" fill="#fff" opacity=".9"/>
  </g>`;
}
const star = (x, y, r, col) => `<path transform="translate(${x},${y}) scale(${r/10})" d="M0,-10 C1.2,-2 2,-1.2 10,0 C2,1.2 1.2,2 0,10 C-1.2,2 -2,1.2 -10,0 C-2,-1.2 -1.2,-2 0,-10Z" fill="${col}"/>`;
let blocks = '';
const s = 170, ox = (1024 - 4 * s - 3 * 12) / 2, oy = 210;
grid.forEach((row, r) => row.forEach((c, k) => { if (c >= 0) blocks += block(ox + k * (s + 12), oy + r * (s + 12), s, c); }));
const grads = C.map(([b, l, d], i) => `<linearGradient id="g${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>${grads}
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa6d8"/><stop offset="1" stop-color="#8a45d0"/></linearGradient>
<radialGradient id="shine" cx=".3" cy=".15" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#shine)"/>
<rect x="${ox-30}" y="${oy-30}" width="${4*s+36+60}" height="${4*s+36+60}" rx="60" fill="#5a2a7a" opacity=".55"/>
${blocks}
${star(830, 170, 70, '#fff3b8')}${star(170, 900, 50, '#ffffff')}${star(880, 880, 38, '#ffe0f4')}${star(150, 150, 34, '#ffffff')}
</svg>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  await page.screenshot({ path: 'icon-1024.png' });
  for (const size of [180, 192, 512]) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0"><div style="width:${size}px;height:${size}px">${svg.replace('width="1024" height="1024" viewBox', `width="${size}" height="${size}" viewBox`)}</div></body></html>`);
    await p.screenshot({ path: size === 180 ? 'icon.png' : `icon-${size}.png` });
  }
  await browser.close();
  fs.writeFileSync('icon.svg', svg);
})();
