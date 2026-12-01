"""Create private local demo settings without displaying or replacing secrets."""
from pathlib import Path
import secrets

root = Path(__file__).resolve().parents[1]
target = root / '.env.demo'
if target.exists():
    raise SystemExit('.env.demo already exists; preserved without changes.')
text = (root / '.env.example').read_text(encoding='utf-8')
for key in ('DB_PASSWORD', 'REDIS_PASSWORD', 'JWT_SECRET', 'ADMIN_PASSWORD'):
    text = text.replace(f'{key}=\n', f'{key}={secrets.token_hex(32)}\n')
target.write_text(text, encoding='utf-8')
target.chmod(0o600)
print('Created .env.demo with random local secrets. Cloudinary remains unset.')
