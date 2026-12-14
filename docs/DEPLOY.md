# Deployment status

## Live services

| Item | Value |
| --- | --- |
| Platform | Railway |
| Project | `amibeingscammed` |
| Service | `amibeingscammed` |
| Runtime URL | `https://amibeingscammed-production.up.railway.app` |
| Volume | `amibeingscammed-volume` mounted at `/data` |
| Health | `/api/health` |
| Console metrics | `/api/console/metrics` (Bearer `SCAM_METRICS_SECRET`) |
| Reported-seller index | `/reports` · `/api/reports/search?q=` |
| Seller claims | `/claim` · `/api/claim` |
| Claims store | `CLAIMS_FILE=/data/claims.json` |

## Custom domain: pending DNS

Railway has the domain `amibeingscammed.bedifferentpackaging.com` attached and is waiting for
ownership validation. Add both records at the `hkdns.host` control panel:

```
CNAME  amibeingscammed                  -> 8kt0isbu.up.railway.app
TXT    _railway-verify.amibeingscammed  -> railway-verify=33e8e4fa033b49cf821ffedda1281420ef36b61579e13e31d6fda44689dcf50d
```

Check with:

```bash
railway domain status
```

Once the CNAME resolves, Railway issues the certificate. `NEXT_PUBLIC_SITE_URL` is already
`https://amibeingscammed.bedifferentpackaging.com`, and the SSO redirect uses that host.

## Test account

| Field | Value |
| --- | --- |
| Email | `sales+play@bedifferentpackaging.com` |
| Password | `ScamCheck!2026` |
| Plan | `test` |
| Billing | exempt, never charged |

The account is seeded on first boot from `TEST_ACCOUNT_EMAILS` and `TEST_ACCOUNT_PASSWORD`. The
password hash lives in `/data/users.json` on the volume. To rotate it, change the Railway variable
and delete `/data/users.json` (or add a new email).

## Platform console (`admin.bedifferentpackaging.com`)

The production console runs from the `baton` repo (`package.json` name `mylittleba`) on Railway
service `baton`.

Code changes prepared:

- `src/lib/console/products.ts` registers product `scam` with name, description, metrics URL and
  app URL.
- `src/lib/console/sso.ts` adds `scam` to the SSO product union.
- `src/app/api/sso/start/route.ts` routes `scam` tickets to `/api/auth/sso`.
- `src/app/console/page.tsx` sends the Admin link to `/account`.

Railway variables set on `baton`:

```
SCAM_APP_URL=https://amibeingscammed-production.up.railway.app
SCAM_METRICS_URL=https://amibeingscammed-production.up.railway.app/api/console/metrics
SCAM_METRICS_SECRET=<same as the scam app>
```

These point at the Railway URL while the custom domain validates. After DNS resolves, change both
to `https://amibeingscammed.bedifferentpackaging.com` and redeploy `baton`.

`CONSOLE_SSO_SECRET` already matches between `baton` and the scam app.

After the `baton` deploy, the console shows an **Am I Being Scammed?** card and opens the app with a
short-lived SSO ticket. Until DNS resolves, the console link points at the custom domain and will
not load; use the Railway URL directly in the meantime.

## Verified end to end

- `/api/health` 200
- Test login 200, `/account` 200
- Conversation analyser: risk 100, 5 findings, DeepSeek second opinion returned
- Bulk: 3 targets, correct handles, ranked rows
- Video review: 11 public Instagram thumbnails in ~7s through Oxylabs and container Chromium
- Console metrics: 200 with bearer, 401 without
- SSO: signed ticket accepted, session cookie set, `/account` 200

## Still to do

1. Add the DNS records above.
2. Confirm the `baton` deploy finished and the console card renders.
3. Point `NEXT_PUBLIC_SITE_URL` (already set) and redeploy only if the domain changes.
4. Before public launch: replace the JSON stores with Postgres/Redis, add moderation for reports,
   and add platform sessions (`IG_SESSION_JSON` / `TIKTOK_SESSION_JSON`) if deeper video capture is
   needed.
