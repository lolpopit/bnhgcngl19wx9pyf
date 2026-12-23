# Shorts 2026-12-16 2D render workflow for the PUBLIC render repo: chunk matrix -> Remotion PNG sequence -> per-chunk x264
# (crf 12, preset slow, -tune animation, yuv420p, High profile, closed GOP) -> concat -c copy -> mux pushed audio (-c copy)
# -> frame-count check -> prerelease asset.  usage: mkwf16.py BRANCH COMP FRAMES NCHUNKS OUT.mp4 CONC [FIRST]
import sys, json
branch, comp, frames, nchunks, out, conc = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]
first = int(sys.argv[7]) if len(sys.argv) > 7 else 0
total = frames - first
step = -(-total // nchunks); ranges = [f"{a}-{min(a + step - 1, frames - 1)}" for a in range(first, frames, step)]
print(f"""name: {branch}
on:
  push:
    branches: [{branch}]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  render:
    runs-on: ubuntu-latest
    timeout-minutes: 90
    strategy:
      fail-fast: false
      max-parallel: 20
      matrix:
        range: {json.dumps(ranges)}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm
      - run: timeout 200 sudo apt-get install -y -qq --no-download libnss3 libgbm1 libasound2t64 >/dev/null 2>&1 || true
      - run: npm ci --no-audit --no-fund
      - name: render
        run: |
          S=$(date +%s); R=${{{{ matrix.range }}}}
          for try in 1 2; do
            rm -rf out/seq; npx remotion render src/index.ts {comp} out/seq --sequence --image-format=png --frames=$R --gl=swangle --concurrency={conc} --timeout=300000 --log=error && break
            echo retry $try
          done
          N=$(ls out/seq/*.png | wc -l); echo "pngs $N took $(( $(date +%s) - S ))s"
          if ! which ffmpeg >/dev/null; then (timeout 150 sudo apt-get install -y -qq --no-install-recommends ffmpeg >/dev/null 2>&1) || true; fi
          if ! which ffmpeg >/dev/null; then curl -sL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz | tar xJ && sudo cp ffmpeg-*-static/ff* /usr/local/bin/; fi
          ffmpeg -version | head -1
          ffmpeg -y -v warning -framerate 30 -pattern_type glob -i 'out/seq/*.png' -c:v libx264 -preset slow -crf 12 -tune animation -profile:v high -pix_fmt yuv420p \\
            -x264-params "keyint=30:min-keyint=1:open-gop=0" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -r 30 out/chunk-$R.mp4
          ls -la out/*.mp4; echo "total $(( $(date +%s) - S ))s"
      - uses: actions/upload-artifact@v4
        with:
          name: chunk-${{{{ matrix.range }}}}
          path: out/*.mp4
          compression-level: 0
          retention-days: 2
  finish:
    needs: [render]
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4
        with:
          sparse-checkout: audio
      - uses: actions/download-artifact@v4
        with:
          pattern: chunk-*
          path: arts
          merge-multiple: true
      - name: concat + mux (stream copy only)
        env:
          GH_TOKEN: ${{{{ github.token }}}}
        run: |
          if ! which ffmpeg >/dev/null; then (timeout 150 sudo apt-get install -y -qq --no-install-recommends ffmpeg >/dev/null 2>&1) || true; fi
          if ! which ffmpeg >/dev/null; then curl -sL https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz | tar xJ && sudo cp ffmpeg-*-static/ff* /usr/local/bin/; fi
          ffmpeg -version | head -1
          ls arts | wc -l
          for f in arts/chunk-*.mp4; do s=$(basename $f .mp4 | sed "s/chunk-//; s/-.*//"); echo "$s $f"; done | sort -n | awk '{{print "file \\x27" $2 "\\x27"}}' > list.txt
          ffmpeg -y -v warning -f concat -safe 0 -i list.txt -c copy -an video.mp4
          if [ -f audio/final_audio.m4a ]; then ffmpeg -y -v warning -i video.mp4 -i audio/final_audio.m4a -map 0:v:0 -map 1:a:0 -c:v copy -c:a copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -movflags +faststart {out}; else cp video.mp4 {out}; fi
          ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,codec_name,profile,pix_fmt,width,height,r_frame_rate -of compact {out}
          ffprobe -v error -show_entries format=duration,size -of compact {out}
          N=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 {out}); echo "frames $N expected {total}"; test "$N" = "{total}"
          timeout 120 gh release create {branch} --target {branch} --title {branch} --notes tmp --prerelease -R ${{{{ github.repository }}}} || true
          timeout 600 gh release upload {branch} {out} --clobber -R ${{{{ github.repository }}}}
""")
