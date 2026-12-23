// node gallery.cjs <repoRoot> <outDir>  — screenshots every components/*/preview.html in light and dark
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [root, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const errs = [];
  const names = fs.readdirSync(path.join(root, 'components')).filter(n => fs.existsSync(path.join(root, 'components', n, 'preview.html')));
  for (const th of ['light', 'dark']) {
    const pg = await b.newPage({ viewport: { width: 960, height: 600 }, colorScheme: th, deviceScaleFactor: 2 });
    pg.on('pageerror', e => errs.push(e.message)); pg.on('requestfailed', r => errs.push('fail ' + r.url()));
    for (const n of names) {
      await pg.goto('file://' + path.join(root, 'components', n, 'preview.html'));
      await pg.evaluate(t => document.documentElement.setAttribute('data-theme', t), th);
      await pg.waitForTimeout(250);
      const box = await pg.evaluate(() => { let x1=1e9,y1=1e9,x2=0,y2=0; for (const el of document.body.querySelectorAll('*')) { if (['SCRIPT','STYLE'].includes(el.tagName)) continue; const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; x1=Math.min(x1,r.left); y1=Math.min(y1,r.top); x2=Math.max(x2,r.right); y2=Math.max(y2,r.bottom); } return {x1,y1,x2,y2}; });
      const pad = 24, x = Math.max(0, box.x1 - pad), y = Math.max(0, box.y1 - pad);
      await pg.screenshot({ path: path.join(out, `${n}-${th}.png`), fullPage: true, clip: { x, y, width: Math.min(960, box.x2 + pad) - x, height: box.y2 + pad - y } });
    }
  }
  console.log(names.length, 'components; errors:', JSON.stringify([...new Set(errs)]).slice(0, 600)); await b.close();
})();
