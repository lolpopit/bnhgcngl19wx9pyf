# Shorts 2026-12-16 3D render workflow for the PUBLIC render repo: chunk matrix (crf 12, x264 slow + tune animation via remotion.config.ts, yuv420p = High profile)
# -> concat -c copy -> mux pushed audio/final_audio.m4a (-c copy, NO -shortest: with stream copy it cut 6 frames, 1863 vs 1869; bt709 tags via h264_metadata bsf) -> frame-count check -> prerelease asset.
# usage: mkwf13.py BRANCH COMP FRAMES NCHUNKS OUT.mp4 CONC
import sys, json
branch, comp, frames, nchunks, out, conc = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]
step = -(-frames // nchunks); ranges = [f"{a}-{min(a + step - 1, frames - 1)}" for a in range(0, frames, step)]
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
    timeout-minutes: 120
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
          S=$(date +%s)
          for try in 1 2; do
            npx remotion render src/index.ts {comp} out/chunk-${{{{ matrix.range }}}}.mp4 --frames=${{{{ matrix.range }}}} --gl=swangle --concurrency={conc} --codec=h264 --crf=12 --x264-preset=slow --pixel-format=yuv420p --image-format=png --muted --timeout=300000 --log=error && break
            echo retry $try
          done
          echo "took $(( $(date +%s) - S ))s"; ls -la out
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
          which ffmpeg || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg >/dev/null)
          ls arts | wc -l
          for f in arts/chunk-*.mp4; do s=$(basename $f .mp4 | sed "s/chunk-//; s/-.*//"); echo "$s $f"; done | sort -n | awk '{{print "file \\x27" $2 "\\x27"}}' > list.txt
          ffmpeg -y -v warning -f concat -safe 0 -i list.txt -c copy -an video.mp4
          ffmpeg -y -v warning -i video.mp4 -i audio/final_audio.m4a -map 0:v:0 -map 1:a:0 -c:v copy -c:a copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart {out}
          ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,codec_name,profile,pix_fmt,width,height,r_frame_rate -of compact {out}
          ffprobe -v error -show_entries format=duration,size -of compact {out}
          N=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 {out}); echo "frames $N expected {frames}"; test "$N" = "{frames}"
          gh release create {branch} --target {branch} --title {branch} --notes tmp --prerelease -R ${{{{ github.repository }}}} || true
          gh release upload {branch} {out} --clobber -R ${{{{ github.repository }}}}
""")
