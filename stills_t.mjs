// usage: node stills_t.mjs COMP out_dir t1 t2 ...  (times in seconds; REUSE=1 reuses the bundle in BDIR)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs'; import path from 'path';
const D = path.dirname(new URL(import.meta.url).pathname);
const [comp, out, ...ts] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const bdir = process.env.BDIR || '/tmp/b_stills';
const serveUrl = process.env.REUSE && fs.existsSync(bdir + '/index.html') ? bdir : await bundle({entryPoint: D + '/src/index.ts', outDir: bdir, publicDir: D + '/public'});
const composition = await selectComposition({serveUrl, id: comp, chromiumOptions: {gl: 'angle'}});
for (const t of ts) { const t0 = Date.now(); const f = Math.round(+t * 30);
  await renderStill({composition, serveUrl, frame: f, output: `${out}/t${String(t).padStart(5, '0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, chromiumOptions: {gl: 'angle'}, timeoutInMilliseconds: 300000,
    onBrowserLog: (l) => { if (l.type === 'error') console.log('LOG', l.text.slice(0, 400)); }});
  console.log('still', t, (Date.now() - t0) / 1000); }
