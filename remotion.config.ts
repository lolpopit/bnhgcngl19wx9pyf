import {Config} from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(1);
Config.setVideoImageFormat('jpeg');
// x264 -tune animation + BT.709 tags on every chunk (no second lossy pass later: chunks are concatenated with -c copy)
Config.overrideFfmpegCommand(({type, args}) => {
  if (process.env.FFDEBUG) console.log('FFARGS', type, args.join(' '));
  const i = args.indexOf('libx264');
  if (i < 0) return args;
  const out = [...args];
  out.splice(i + 1, 0, '-tune', 'animation', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709');
  return out;
});
