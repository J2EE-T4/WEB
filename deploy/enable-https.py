"""Prepare nginx config for the trusted IP certificate issued on this server."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
target = root / 'shared/nginx.conf'
backup = root / '.local-demo/nginx-before-https.conf'
if not backup.exists():
    shutil.copyfile(target, backup)
text = (root / 'interacthub-frontend/nginx.conf').read_text()
text = text.replace('    listen 80;', '''    listen 443 ssl;
    ssl_certificate /etc/letsencrypt/live/18.143.88.206/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/18.143.88.206/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:TLS:10m;''')
text = text.replace('    server_name _;', '    server_name 18.143.88.206;')
text += '''
server {
    listen 80;
    server_name 18.143.88.206;
    location = /healthz { return 200 'ok'; }
    location ^~ /.well-known/acme-challenge/ { root /var/www/acme; }
    location / { return 301 https://18.143.88.206$request_uri; }
}
'''
target.write_text(text)
print('Prepared HTTPS config; validate nginx config before reloading.')
