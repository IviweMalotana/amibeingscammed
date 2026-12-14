# Am I Being Scammed?

A fraud-risk check for buyers on Instagram, TikTok, Facebook and WhatsApp. Paste a handle, a
profile link or a store URL and the app builds an explainable report: account identity, stolen
content, payment setup, domain age, community reports and a weighted seller checklist. It also
reads the sales conversation and screens whole lists of sellers.

Built in South Africa, usable anywhere. The deep-dive evidence pack is in
[`docs/industry-research.md`](docs/industry-research.md), and the field research into anti-scam
creators and their detection patterns is in
[`docs/research/anti-scam-creators.md`](docs/research/anti-scam-creators.md).

**Live target:** `https://amibeingscammed.bedifferentpackaging.com`

---

## What is in the box

| Surface | What it does | Auth |
| --- | --- | --- |
| `/` → `/scan?q=…` | Full single-seller report: profile, website, domain, reverse-image links, community reports, checklist | Open |
| `/conversation` | Paste a DM thread or upload a screenshot. Finds urgency, deposit pressure, irreversible rails, proof refusal, identity churn, OTP requests. Quotes the lines. | Account |
| `/bulk` | Up to 50 handles/links at once, four in parallel, ranked table, CSV export | Account |
| `/media` | Drives headless Chromium through the Oxylabs residential proxy, captures public video thumbnails and builds reverse-search links | Account |
| `/playbook` | 14 documented scam techniques and the 5-stage anatomy | Open |
| `/method` | Scoring transparency, limits, privacy | Open |
| `/report` | Community report intake | Open |
| `/reports` | Searchable reported-seller index, clustered by phone, invoice reference and domain | Open |
| `/claim` | Seller right-of-reply: registration, address and live-video verification | Open |
| `/account` | Plan, billing status, tools | Account |

### Test / play account

The account is seeded at boot from `TEST_ACCOUNT_EMAILS` + `TEST_ACCOUNT_PASSWORD`:

- **Email:** `sales+play@bedifferentpackaging.com`
- **Password:** set in `TEST_ACCOUNT_PASSWORD` (local `.env.local`, Railway variables)
- **Plan:** `test`, `billingExempt: true`

`billingExempt` is computed from `TEST_ACCOUNT_EMAILS` on every SSO or seed, so adding Paystack
later cannot charge it. Any email on that list is exempt.

---

## Run locally

```bash
npm install
npm run dev
# http://localhost:3000
```

Windows PowerShell blocks `npm.ps1`; use `cmd /c "npm run dev"`.

A local Chromium is used for video review. Set `PLAYWRIGHT_EXECUTABLE_PATH` to Chrome/Chromium if
the default is not found.

Production build:

```bash
cmd /c "npm run build"
cmd /c "npm start"
```

---

## Environment

Copy `.env.example` to `.env.local`.

```ini
NEXT_PUBLIC_SITE_URL=https://amibeingscammed.bedifferentpackaging.com
AUTH_SECRET=            # signs session cookies
CONSOLE_SSO_SECRET=     # shared with MyLittleBA for console single sign-on
SCAM_METRICS_SECRET=    # bearer token for /api/console/metrics

TEST_ACCOUNT_EMAILS=sales+play@bedifferentpackaging.com
TEST_ACCOUNT_PASSWORD=

PLAYWRIGHT_EXECUTABLE_PATH=
OXYLABS_PROXY_URL=http://pr.oxylabs.io:7777
OXYLABS_PROXY_USERNAME=
OXYLABS_PROXY_PASSWORD=

IG_SESSION_JSON=        # optional Playwright storageState for Instagram
TIKTOK_SESSION_JSON=    # optional Playwright storageState for TikTok

DEEPSEEK_API_KEY=       # optional second-opinion paragraph
DEEPSEEK_MODEL=deepseek-chat
GEMINI_API_KEY=         # optional screenshot transcription
GEMINI_MODEL=gemini-3.8-flash

USERS_FILE=/data/users.json
REPORTS_FILE=/data/reports.json
FEEDBACK_FILE=/data/feedback.json
METRICS_FILE=/data/metrics.json
```

No key is required for a scan. Without AI keys the deterministic analyser still works; without
Oxylabs the browser runs direct; without session cookies the platforms may serve a login wall and
the app reports that instead of guessing.

---

## Architecture

```
app/
  page.tsx                  landing + checker
  scan/page.tsx             streaming report shell
  conversation/page.tsx     chat analyser
  bulk/page.tsx             bulk console
  media/page.tsx            video review
  login/page.tsx            sign in
  account/page.tsx          plan + tools
  playbook|method|report    content and intake
  api/
    scan                    JSON scan (future WhatsApp bot)
    conversation            text or screenshot → risk
    bulk                    up to 50 scans, 4 concurrent
    media                   Playwright video capture
    auth/{login,logout,me,sso}
    console/metrics         aggregate metrics for MyLittleBA
    health                  Railway healthcheck
components/
  ScanForm, ResultView, ConversationTool, BulkTool, MediaTool,
  LoginForm, LogoutButton, ReportForm
lib/
  scan.ts                   orchestrator
  analyze.ts                raw data → signals
  score.ts                  weighted scoring
  conversation.ts           deterministic chat rules
  vision.ts                 Gemini OCR + DeepSeek second opinion
  auth.ts                   users, scrypt passwords, signed sessions
  console-sso.ts            MyLittleBA ticket verification
  metrics.ts                counters for the platform console
  store.ts                  reports/feedback persistence
  sources/
    instagram, tiktok, facebook, website, domain, media, phone
    browser.ts              Playwright + Oxylabs capture
docs/
  industry-research.md      global proof of need, SA deep dive
```

### Data sources (zero-key)

| Source | What it gives us |
| --- | --- |
| Instagram / TikTok / Facebook public pages | followers, posts, bio, avatar, verification, captions |
| Seller website HTML | payment providers, policies, address, CIPC/VAT, contact, prices |
| RDAP (`rdap.org`) | domain registration date |
| Certificate Transparency (`crt.sh`) | domain-age fallback for `.co.za` |
| DNS / TLS | nameservers, MX, SPF, DMARC, certificate issuer |
| Playwright + Oxylabs | public video URLs and thumbnails for reverse search |
| Community reports | buyer-submitted incidents keyed by handle/domain |

Every collector has a timeout, byte cap and graceful failure. A blocked platform lowers
**confidence**; it does not invent data.

### Scoring

- Signals carry severities (`critical`, `high`, `medium`, `low`, `positive`, `info`).
- Category weights: community 1.35, content 1.25, payment 1.15, identity/website/behaviour 1.0,
  social 0.9.
- Positives reduce risk by at most 32 points and never erase a critical flag.
- Bands: 0–24 few red flags · 25–49 caution · 50–74 high · 75–100 very high. Below 30 confidence
  with nothing serious found, the verdict is **“not enough evidence”**.
- The UI never says “safe to pay”.

### Conversation analysis

13 weighted rules map text to findings: OTP/PIN requests, irreversible payment rails, deposit
first, fake fees, urgency, live-proof refusal, off-platform moves, identity churn, too-good pricing,
manufactured trust, identity-document harvesting and post-payment threats. Six positive rules
(card checkout, invoice, company registration, inspection, live video, refund policy) can reduce
risk. Gemini transcribes screenshots; DeepSeek adds an optional short second opinion. Both are
best-effort.

---

## Deploy on Railway

**Live now:** `https://amibeingscammed-production.up.railway.app`
**Project:** `amibeingscammed` · **Service:** `amibeingscammed` · **Volume:** `/data`

The app needs a container for Playwright and a volume for the JSON stores.

```bash
railway init -n amibeingscammed
railway add -s amibeingscammed
railway volume add -m /data
# set the env vars from .env.example
railway up
railway domain
```

Dockerfile installs Debian `chromium` and sets `PLAYWRIGHT_EXECUTABLE_PATH=/usr/bin/chromium`. The
volume keeps users, reports, feedback and metrics across deploys.

### Attach the subdomain

Parent DNS for `bedifferentpackaging.com` is at `hkdns.host`. Add these records there:

```
Type:  CNAME
Name:  amibeingscammed
Value: 8kt0isbu.up.railway.app

Type:  TXT
Name:  _railway-verify.amibeingscammed
Value: railway-verify=33e8e4fa033b49cf821ffedda1281420ef36b61579e13e31d6fda44689dcf50d
```

Then verify with `railway domain status`. Railway issues the certificate once the CNAME resolves.
`NEXT_PUBLIC_SITE_URL` is already set to the custom domain.

Vercel also works for the static pages and scanning, but **Playwright video review will not run**
there without a container; the API returns a clear failure instead of crashing.

---

## Platform console integration

The console lives in `mylittleba` at `https://admin.bedifferentpackaging.com/console`.

This app is registered as the product **`scam`**:

- `mylittleba/src/lib/console/products.ts` — product card, metrics URL, app URL.
- `mylittleba/src/lib/console/sso.ts` — `scam` added to the SSO product union.
- `mylittleba/src/app/api/sso/start/route.ts` — redirects tickets to `/api/auth/sso`.
- This app verifies the shared `CONSOLE_SSO_SECRET` ticket and opens a normal session.

Set in MyLittleBA's environment:

```
SCAM_APP_URL=https://amibeingscammed.bedifferentpackaging.com
SCAM_METRICS_URL=https://amibeingscammed.bedifferentpackaging.com/api/console/metrics
SCAM_METRICS_SECRET=<same value as this app>
```

`CONSOLE_SSO_SECRET` must be identical in both services. Aggregate metrics only: scans,
conversations, bulk handles, reports, feedback and browser runs. No emails, handles or report text.

---

## Persistence caveat

JSON files in `data/` are fine locally and on a Railway volume. On a read-only serverless host the
app keeps state in memory for that instance. Before a public launch, swap `lib/store.ts`,
`lib/auth.ts` and `lib/metrics.ts` for Postgres/Neon, Supabase or Redis. The write surfaces are
small and isolated.

---

## WhatsApp bot (next)

1. User forwards a link or types `@handle` to the WhatsApp number.
2. Webhook calls `POST /api/scan` and replies with a compact message:
   `High risk (72/100). 3 reasons… Reply CHECK for the full report.`
3. Full report returns as a short link or an image card.
4. `SCAM` files a report; `SAFE` / `LOST` submits outcome feedback.
5. A forwarded chat screenshot goes to `POST /api/conversation` (Gemini OCR + rules).

Needs: WhatsApp Business Cloud API number, verified Meta business, webhook route and persistent
storage. The scan and analysis layers do not change.

---

## Limits and ethics

- Public pages only. No logins, no private APIs, no credential use.
- Automated checks are an **opinion**, not a criminal finding. False positives are possible.
- Bought followers and paid verification are not proof of legitimacy.
- We cannot see bank-account ownership; the buyer must compare names and registration records.
- Reports are user-generated. Moderate them before they affect public scoring.
- Never ask a user for an OTP, PIN, password or banking login. The app does not.

If you are a legitimate seller flagged incorrectly, contact
`hello@bedifferentpackaging.com` with your registration, address and a live-video verification.
