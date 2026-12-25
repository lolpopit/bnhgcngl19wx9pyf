# Push a folder as a fresh single-commit branch to the PUBLIC render repo via the Git Data API (api.github.com only).
# usage: push_api.py BRANCH SRC_DIR [extra_path=repo_path ...]   (skips node_modules/out/.env; refuses any .env or key file)
import sys, os, json, base64, urllib.request
REPO = 'lolpopit/bnhgcngl19wx9pyf'; API = f'https://api.github.com/repos/{REPO}'
branch, src = sys.argv[1], sys.argv[2]; extra = [a.split('=', 1) for a in sys.argv[3:]]
def call(method, url, body=None):
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None, headers={'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read() or b'{}')
files = []
for root, dirs, fs in os.walk(src):
    dirs[:] = [d for d in dirs if d not in ('node_modules', 'out', '.remotion')]
    for f in fs:
        p = os.path.join(root, f); rel = os.path.relpath(p, src)
        if f.startswith('.env') or 'key' in f.lower() and f.endswith(('.txt', '.json')): sys.exit('refusing secret-like file ' + rel)
        if f.endswith(('.mp4', '.wav')): continue
        files.append((rel, p))
for local, rp in extra: files.append((rp, local))
tree = []
for rel, p in files:
    data = open(p, 'rb').read()
    b = call('POST', API + '/git/blobs', {'content': base64.b64encode(data).decode(), 'encoding': 'base64'})
    tree.append({'path': rel, 'mode': '100644', 'type': 'blob', 'sha': b['sha']})
t = call('POST', API + '/git/trees', {'tree': tree})
c = call('POST', API + '/git/commits', {'message': f'{branch} render', 'tree': t['sha'], 'parents': []})
try: call('POST', API + '/git/refs', {'ref': f'refs/heads/{branch}', 'sha': c['sha']})
except urllib.error.HTTPError: call('PATCH', API + f'/git/refs/heads/{branch}', {'sha': c['sha'], 'force': True})
print('pushed', branch, len(tree), 'files', c['sha'])
