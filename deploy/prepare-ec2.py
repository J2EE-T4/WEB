"""Verify transferred working sources and set non-secret EC2 origin values."""
from pathlib import Path
import hashlib
import json
import os
import shutil

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / '.source-manifest.json').read_text())
for name, expected in manifest.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == expected, f'Source mismatch: {name}'
print(f'Verified {len(manifest)} source files against local working-file manifest.')
settings = root / '.env.demo'
os.chmod(settings, 0o600)
lines = settings.read_text().splitlines()
updated = []
for line in lines:
    if line.startswith('APP_ALLOWED_ORIGINS='):
        line = 'APP_ALLOWED_ORIGINS=https://18.143.88.206,http://18.143.88.206,http://localhost:*,http://127.0.0.1:*'
    updated.append(line)
settings.write_text('\n'.join(updated) + '\n')
os.chmod(settings, 0o600)
shared = root / 'shared'
(shared / 'acme').mkdir(exist_ok=True)
if not (shared / 'nginx.conf').exists():
    shutil.copyfile(root / 'interacthub-frontend/nginx.conf', shared / 'nginx.conf')
values = dict(line.split('=', 1) for line in updated if line and not line.startswith('#') and '=' in line)
missing = [k for k in ('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET') if not values.get(k, '').strip()]
print('Cloudinary missing variables: ' + ', '.join(missing) if missing else 'Cloudinary variables present; upload still needs verification.')
