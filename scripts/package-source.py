"""Package the current working files, including uncommitted fixes, without secrets."""
from pathlib import Path
import hashlib
import io
import json
import tarfile

root = Path(__file__).resolve().parents[1]
entries = ['compose.yml', 'compose.ec2.yml', '.gitignore', '.env.example', 'README.md', 'PROJECT_AUDIT.md',
           'deploy', 'scripts', 'interacthub-backend/pom.xml', 'interacthub-backend/Dockerfile',
           'interacthub-backend/.dockerignore', 'interacthub-backend/src',
           'interacthub-frontend/Dockerfile', 'interacthub-frontend/.dockerignore',
           'interacthub-frontend/package.json', 'interacthub-frontend/package-lock.json',
           'interacthub-frontend/index.html', 'interacthub-frontend/nginx.conf',
           'interacthub-frontend/vite.config.ts', 'interacthub-frontend/postcss.config.js',
           'interacthub-frontend/tailwind.config.js', 'interacthub-frontend/src', 'interacthub-frontend/public']
entries += [str(p.relative_to(root)) for p in (root / 'interacthub-frontend').glob('tsconfig*.json')]
excluded = {'.git', 'node_modules', 'target', 'dist', '.gradle', '.local-demo', '.codex', '.idea', '__pycache__', 'test-results', 'playwright-report'}
files = set()
for entry in entries:
    item = root / entry
    if not item.exists():
        continue
    for p in ([item] if item.is_file() else item.rglob('*')):
        if not p.is_file() or p.is_symlink():
            continue
        rel = p.relative_to(root)
        if any(part in excluded for part in rel.parts):
            continue
        if (p.name.startswith('.env') and p.name != '.env.example') or p.suffix in {'.pem', '.log', '.pyc'}:
            continue
        files.add(p)
out = root / '.local-demo' / 'source-ec2.tar.gz'
out.parent.mkdir(exist_ok=True)
manifest = {}
with tarfile.open(out, 'w:gz') as archive:
    for p in sorted(files):
        rel = p.relative_to(root).as_posix()
        manifest[rel] = hashlib.sha256(p.read_bytes()).hexdigest()
        archive.add(p, arcname=rel, recursive=False)
    payload = json.dumps(manifest, sort_keys=True).encode()
    info = tarfile.TarInfo('.source-manifest.json')
    info.size = len(payload)
    archive.addfile(info, io.BytesIO(payload))
print(f'Packaged {len(files)} current files; archive bytes={out.stat().st_size}; sha256={hashlib.sha256(out.read_bytes()).hexdigest()}')
