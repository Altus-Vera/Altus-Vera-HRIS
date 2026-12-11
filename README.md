# Altus Vera HRIS

Human resource information system: employees, organisation, lifecycle, attendance and leave, payroll,
performance, training, expenses, analytics and administration.

| Folder    | What it is                                                                 |
|-----------|----------------------------------------------------------------------------|
| `web/`    | React + TypeScript front end (Vite)                                        |
| `server/` | Node.js + TypeScript REST API (Express 5, Knex, Microsoft SQL Server)      |
| `docs/`   | Product guide                                                              |

## Requirements

- Node.js 22 or later (24 recommended) and npm
- Microsoft SQL Server 2019 or later (Express is fine) with TCP/IP enabled

## Local development

```bash
cd server
cp .env.example .env        # then fill in the DB_* settings, JWT_SECRET and SEED_ADMIN_PASSWORD
npm install
npm run migrate             # creates the tables added by the Node API
npm run seed                # optional: demo data and the admin account (safe to re-run)
npm run dev                 # API on http://localhost:5000

cd ../web
npm install
npm run dev                 # UI on http://localhost:5173 (proxies /api and /uploads to the API)
```

On Windows, `start.bat` runs the migration and starts both servers.

### API scripts (`server/`)

| Script              | Purpose                                                  |
|---------------------|----------------------------------------------------------|
| `npm run dev`       | Start with auto-reload                                   |
| `npm run build`     | Compile to `dist/`                                       |
| `npm start`         | Run the compiled build                                   |
| `npm run typecheck` | Type-check without emitting                              |
| `npm test`          | Integration tests (Vitest + supertest) against the DB in `.env`; rows they create are removed afterwards |
| `npm run migrate`   | Apply pending migrations (`npm run migrate -- down` rolls back the last batch) |
| `npm run seed`      | Insert demo data where it is missing                     |

### Configuration

All settings come from environment variables; see `server/.env.example` for the full list.
Never commit `server/.env`. In production set `NODE_ENV=production`, a long random `JWT_SECRET`
(`openssl rand -base64 48`), `CORS_ORIGINS` to the UI's origin, and `DB_ENCRYPT=true`.

### Security

- Passwords are hashed with Argon2id. Hashes created by the previous ASP.NET Identity backend still
  verify and are upgraded to Argon2id at the next successful sign-in.
- JWT bearer authentication; accounts lock for 15 minutes after 5 failed sign-ins and sign-in is rate-limited per IP.
  Unknown usernames take as long to reject as wrong passwords, so timing does not reveal accounts.
- Every request re-checks the account (cached for 30 seconds): deactivating, locking or deleting a user, or changing
  their password or role, invalidates tokens already issued. Roles are read from the database, not the token.
- Role policy: Admin and HR manage data; Managers can read and approve/reject; other roles (e.g. Employee) get 403.
  Payroll and data import/export are limited to Admin and HR, administration to Admin.
- Employee attachments under `/uploads` require sign-in and are always served as downloads.
- Helmet security headers, a CORS allow-list, a per-IP API rate limit (`API_RATE_LIMIT`), request validation with zod
  and parameterised SQL only.
- Structured JSON logs (pino); passwords and tokens are never logged.

## Deploying on Linux

The example below uses Ubuntu, a service user `hris` and the app in `/opt/altus-vera-hris`.

### 1. Build

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin hris
sudo mkdir -p /opt/altus-vera-hris && sudo chown hris: /opt/altus-vera-hris
# copy or clone the repository into /opt/altus-vera-hris, then:
cd /opt/altus-vera-hris/server
sudo -u hris npm ci
sudo -u hris npm run build
sudo -u hris cp .env.example .env && sudo -u hris chmod 600 .env   # edit the values
sudo -u hris npm run migrate
sudo -u hris npm prune --omit=dev

cd ../web
sudo -u hris npm ci
sudo -u hris npm run build        # static files in web/dist
```

### 2a. Run the API with systemd

`/etc/systemd/system/altus-vera-hris.service`:

```ini
[Unit]
Description=Altus Vera HRIS API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=hris
WorkingDirectory=/opt/altus-vera-hris/server
ExecStart=/usr/bin/node --env-file=.env dist/server.js
Restart=on-failure
RestartSec=5
Environment=NODE_ENV=production
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now altus-vera-hris
journalctl -u altus-vera-hris -f      # logs
```

### 2b. Or run the API with PM2

```bash
sudo npm install -g pm2
cd /opt/altus-vera-hris/server
sudo -u hris pm2 start dist/server.js --name altus-vera-hris --node-args="--env-file=.env"
sudo -u hris pm2 save
sudo pm2 startup systemd -u hris --hp /home/hris   # start on boot
```

### 3. Serve the UI and proxy the API with nginx

```nginx
server {
    listen 80;
    server_name hris.example.com;

    root /opt/altus-vera-hris/web/dist;
    index index.html;

    location /api/    { proxy_pass http://127.0.0.1:5000; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
    location /uploads/ { proxy_pass http://127.0.0.1:5000; }
    location /health  { proxy_pass http://127.0.0.1:5000; }
    location /        { try_files $uri /index.html; }

    client_max_body_size 25m;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" always;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy no-referrer always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
}
```

Set `TRUST_PROXY=1` in `server/.env` when the API sits behind nginx, add TLS (for example with certbot),
and set `CORS_ORIGINS=https://hris.example.com`.
