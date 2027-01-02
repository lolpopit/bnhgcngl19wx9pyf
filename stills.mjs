// usage: node stills.mjs COMP out_dir frame1 frame2 ...   (bundles once into /tmp/b03_mother; REUSE=1 reuses the bundle)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs'; import path from 'path';
const D = path.dirname(new URL(import.meta.url).pathname);
const [comp, out, ...frames] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const serveUrl = process.env.REUSE && fs.existsSync('/tmp/b03_mother/index.html') ? '/tmp/b03_mother' : await bundle({entryPoint: D + '/src/index.ts', outDir: '/tmp/b03_mother', publicDir: D + '/public'});
const composition = await selectComposition({serveUrl, id: comp, chromiumOptions: {gl: 'swangle'}, inputProps: process.env.DBG ? {dbg: JSON.parse(process.env.DBG)[0], clean: true} : {}});
const DBG = process.env.DBG ? JSON.parse(process.env.DBG) : null;
const list = DBG ? DBG.map((d, i) => i) : frames;
for (const f of list) { const t0 = Date.now(); const inputProps = DBG ? {dbg: DBG[f], clean: true} : {};
  const comp2 = DBG ? await selectComposition({serveUrl, id: comp, chromiumOptions: {gl: 'swangle'}, inputProps}) : composition;
  await renderStill({composition: comp2, serveUrl, frame: DBG ? 0 : +f, inputProps, output: `${out}/f${String(f).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 300000,
    onBrowserLog: (l) => { if (l.type === 'error' || l.type === 'warning') console.log('LOG', l.text.slice(0, 300)); }});
  console.log('still', f, (Date.now() - t0) / 1000); }
