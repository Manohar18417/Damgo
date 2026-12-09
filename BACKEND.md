# DAMGO form backend

The public site at <https://damgo.beacon.host> is static. It keeps the WhatsApp
hand-off for contact messages, supplier requests and shop orders.

The Node server in `server.js` adds a copy-saving backend for when the site is
hosted somewhere that can run Node:

```bash
npm install
npm run build
ADMIN_TOKEN="choose-a-long-random-token" npm start
```

- Contact messages, supplier requests and orders are appended to
  `data/enquiries/enquiries.jsonl` (override the folder with `DATA_DIR`).
- The server sends an `X-DAMGO-Forms: enabled` header on its HTML. The browser
  only posts a copy when that header is present, so the static Beacon site does
  not call a missing API.
- `/admin.html` lists saved enquiries after you enter the same `ADMIN_TOKEN`.
  The list endpoint is `GET /api/enquiries` with an
  `Authorization: Bearer <token>` header.
- The public write endpoint is rate-limited to six posts per IP per minute and
  stores only the fields shown in the forms. Set `ADMIN_TOKEN` in the host's
  environment; never commit it.
- If `ADMIN_TOKEN` is unset, writing still works and the team list is disabled.

The WhatsApp hand-off always runs first, so the live static site keeps working
even without this server.
