#!/usr/bin/env node
// Compare an original page with its rebuild at phone, tablet and desktop widths.
// Usage: node compare.js <original-url> <rebuild-url-or-html-file> <output-dir>
// Writes, per width: original-<w>.png, rebuild-<w>.png, side-<w>.png (original | rebuild | diff),
// and report.json with a similarity score (0-100) per width.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const WIDTHS = [390, 768, 1440];
// Similarity = share of content pixels that match (pixels blank in both pages are ignored).
const MAX_HEIGHT = 4000; // shortcut: compares only the first 4000px of each page, raise it for very long pages

async function main() {
  const [original, rebuildArg, outDir] = process.argv.slice(2);
  if (!original || !rebuildArg || !outDir) {
    console.error('Usage: node compare.js <original-url> <rebuild-url-or-html-file> <output-dir>');
    process.exit(2);
  }
  const rebuild = /^https?:|^file:/.test(rebuildArg) ? rebuildArg : 'file://' + path.resolve(rebuildArg);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const report = { original, rebuild, widths: [] };
  try {
    for (const width of WIDTHS) {
      const shots = {};
      for (const [name, url] of [['original', original], ['rebuild', rebuild]]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
        try {
          await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.waitForTimeout(3000));
          const height = Math.min(MAX_HEIGHT, await page.evaluate(() => document.documentElement.scrollHeight));
          const file = path.join(outDir, `${name}-${width}.png`);
          await page.screenshot({ path: file, clip: { x: 0, y: 0, width, height } });
          shots[name] = file;
        } finally {
          await page.close();
        }
      }
      const result = await diff(browser, shots.original, shots.rebuild, path.join(outDir, `side-${width}.png`));
      report.widths.push({ width, ...result });
    }
  } finally {
    await browser.close();
  }
  report.average = Math.round(report.widths.reduce((s, w) => s + w.similarity, 0) / report.widths.length);
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

// Pixel diff done inside the browser with a canvas: no extra dependency.
async function diff(browser, aFile, bFile, sideFile) {
  const page = await browser.newPage();
  try {
    const toUrl = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    const out = await page.evaluate(async ([a, b]) => {
      const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
      const ctx = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h); };
      const da = ctx(ia), db = ctx(ib);
      const side = document.createElement('canvas'); side.width = w * 3; side.height = h;
      const s = side.getContext('2d');
      s.drawImage(ia, 0, 0); s.drawImage(ib, w, 0);
      const dd = s.createImageData(w, h);
      // Score only "content" pixels (different from the page's own corner colour), so blank space can't inflate it.
      const far = (d, i, j) => Math.max(Math.abs(d.data[i] - d.data[j]), Math.abs(d.data[i + 1] - d.data[j + 1]), Math.abs(d.data[i + 2] - d.data[j + 2])) > 40;
      const farAB = (i) => Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2])) > 40;
      let changed = 0, content = 0;
      for (let i = 0; i < da.data.length; i += 4) {
        if (far(da, i, 0) || far(db, i, 0)) content++;
        const bad = farAB(i);
        if (bad) changed++;
        dd.data[i] = bad ? 255 : da.data[i] * 0.3 + 178; dd.data[i + 1] = bad ? 0 : da.data[i + 1] * 0.3 + 178;
        dd.data[i + 2] = bad ? 0 : da.data[i + 2] * 0.3 + 178; dd.data[i + 3] = 255;
      }
      s.putImageData(dd, w * 2, 0);
      return { changed, total: Math.max(content, changed, 1), heights: [ia.height, ib.height], side: side.toDataURL('image/png') };
    }, [toUrl(aFile), toUrl(bFile)]);
    fs.writeFileSync(sideFile, Buffer.from(out.side.split(',')[1], 'base64'));
    return {
      similarity: Math.round(100 * (1 - out.changed / out.total)),
      changed_pixels: out.changed,
      height_original: out.heights[0],
      height_rebuild: out.heights[1],
      side_by_side: sideFile,
    };
  } finally {
    await page.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
