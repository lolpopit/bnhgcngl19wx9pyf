// usage: node frames.mjs COMP start end every outdir   (one browser tab, so the GL warm-up is paid once)
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import fs from 'fs';
const D = '/workspace/projects/2e49314a-c9fd-44c1-9bd5-b1a444851159/repo/shorts/2026-12-16/3d/video';
const [comp, a, b, n, out] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const serveUrl = process.env.REUSE && fs.existsSync('/tmp/b16_3d/index.html') ? '/tmp/b16_3d' : await bundle({entryPoint: D + '/src/index.ts', outDir: '/tmp/b16_3d', publicDir: D + '/public'});
const composition = await selectComposition({serveUrl, id: comp, chromiumOptions: {gl: 'swangle'}});
const t0 = Date.now();
await renderFrames({composition, serveUrl, frameRange: [+a, +b], everyNthFrame: +n, outputDir: out, imageFormat: 'jpeg', jpegQuality: 80, concurrency: 1, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 240000,
  onFrameUpdate: (f) => console.log('frame', f, Math.round((Date.now() - t0) / 1000) + 's'), onBrowserLog: (l) => { if (l.type === 'error') console.log('LOG', l.text.slice(0, 200)); }});
console.log('done', (Date.now() - t0) / 1000);
