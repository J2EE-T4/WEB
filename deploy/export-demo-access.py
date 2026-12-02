"""Write usable demo logins to a private file, never to terminal output."""
from pathlib import Path
import json
import os

root = Path(__file__).resolve().parents[1]
state = json.loads((root / '.local-demo/state.json').read_text())
env = dict(line.split('=', 1) for line in (root / '.env.demo').read_text().splitlines()
           if line and not line.startswith('#') and '=' in line)
accounts = [{'role': 'user', 'email': state[key]['email'], 'password': state['password']} for key in ('a', 'b')]
accounts.append({'role': 'admin', 'email': 'admin@interacthub.com', 'password': env['ADMIN_PASSWORD']})
target = root / '.local-demo/demo-access.json'
target.write_text(json.dumps({'url': 'https://18.143.88.206', 'accounts': accounts}, indent=2))
os.chmod(target, 0o600)
print('Saved demo logins to private .local-demo/demo-access.json (mode 600).')
