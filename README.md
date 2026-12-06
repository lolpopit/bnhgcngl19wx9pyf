# Noor Render — GitHub Actions render path

Free render path for the YouTube channel **Noor — Islamic Stories** (@NoorIn3D).
Renders Remotion / Three.js Shorts (1080×1920, 30 fps, ~2000 frames) on
GitHub Actions runners with SwiftShader software WebGL — no GPU needed.
Second production path next to Kaggle (~2.5 s/frame there); the two paths
render different videos in parallel.

## How it works

- The repo holds the **source of truth**: `src/` (Remotion composition),
  `package.json` / `package-lock.json`, and this workflow.
- Binary assets (Meshy `.glb` models, voice, music) are **not** in the repo
  (the GitHub connector cannot push binaries). Each run downloads the
  project pack zip from Google Drive (anyone-with-link) and verifies its
  sha256 before unpacking `public/` + `manifest.json`.
- The frame range is sharded across matrix jobs (`--frames=` per job,
  `--gl=swiftshader`, `--chrome-mode=chrome-for-testing`,
  `--concurrency=1`). Chunks are uploaded as artifacts; the `concat` job
  stitches them with ffmpeg and publishes the result on the `outputs`
  branch under `outputs/<label>/` (`final.mp4`, `results.json`, stills).
- Output is **video-only** (audio is mixed later by the host finish script,
  same as the Kaggle path).

## Test run

Pushing `.github/workflows/render.yml` triggers a 30-frame test
(range `0-29`, composition `NoorVideo04`, label `test-0-29`).
Check `outputs/test-0-29/results.json` on the `outputs` branch.

## Full run (production)

Actions → `Noor render` → `Run workflow`, with inputs:

| input | example for a full video |
|---|---|
| `composition` | `NoorVideo05` |
| `pack_url` / `pack_file_id` / `pack_sha256` | the video's Drive pack (see below) |
| `ranges` | `["0-244","245-489","490-734","735-979","980-1224","1225-1469","1470-1714","1715-1956"]` (1957 frames; adjust per video: 8 ranges of ceil(total/8)) |
| `label` | `video-05-3d` |
| `full_run` | `true` |

Each range renders on its own 4 vCPU / 16 GB runner (6 h job timeout).
A full ~2000-frame video is ~8 × ~10–25 min of wall clock in parallel,
plus npm ci + pack download per job (~2–3 min each).

## Per-video pack

Build with `gpu-render/pack.sh` in the youtube-channel workspace, upload
the zip to Google Drive, share anyone-with-link, and pass its URL + sha256
as workflow inputs. Current packs:

- Video 04 (test): `noor-video04-gpu-pack.zip`, 83,330,780 bytes,
  sha256 `e7a2c5e3688f48cc2b6b77f2888c75e0eb5bcbba31c8b201ff658c7ff8cde354`,
  composition `NoorVideo04`, 1957 frames.

## Limits / notes

- Public repo = unlimited standard-runner minutes. Keep usage reasonable:
  this is an occasional video render, not a render farm.
- Artifacts are kept 14 days; the `outputs` branch is the durable record.
- If SwiftShader ever fails on the runner, the render log (in the chunk
  artifact) shows the exact error — check it before retrying.
