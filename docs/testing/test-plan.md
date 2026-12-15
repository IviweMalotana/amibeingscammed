# Test plan — seller fraud checks

Version 1.0 · 14 December 2026 · target: `https://amibeingscammed.bedifferentpackaging.com`

## 1. Purpose

Prove the app behaves correctly across four questions:

1. **Does it detect known-accused pages from public data alone?**
2. **Does it avoid over-flagging when there is no evidence?**
3. **Does community evidence change the verdict in the right direction?**
4. **Do the tools and guard rails work (auth, claims, bulk, conversation, video)?**

This is an evidence-weighted test, not a claim that any named page is criminally guilty.
Scores are risk indicators.

## 2. Test data sets

### A. Removed / renamed accused pages (expected: unproven, not a false high)

| Handle | Source | Expected |
| --- | --- | --- |
| `@zenvora_furniture` | Nathy video, 6 Dec 2026 (1,999 likes, 145 comments) | unproven — page removed from TikTok |
| `@furniture.centre33` | Nathy video, 1 Dec 2026 | unproven — page removed from TikTok |

### B. Surviving accused pages (expected: low/caution from public profile alone; no critical without reports)

| Handle | Public accusation |
| --- | --- |
| `@bt.furnitures` | Named in comments under the Zenvora video; 1 community report on file |
| `@umzicrafts.furniture` | Nathy video, 11 Dec 2026 |
| `@mastercraft.projects` | Nathy video, 8 Dec 2026 |
| `@vukona2386` | Nathy video, 12 Dec 2026 |
| `@scentplugwholesale` | Nathy video; R23,264.92 loss claimed in caption |
| `@brettnerllg` | Nathy video, 29 Nov 2026; profile display name now HKFHBJ7788 |

### C. Controls (expected: not high / not critical)

| Target | Reason |
| --- | --- |
| `@nike` | Global brand, large audience, verified; should not be flagged |
| `@unathigobe8` | Anti-scam creator; not a seller |
| `example.com` | Neutral website; should show no scam evidence |

### D. Known fake storefront

| Target | Source | Expected |
| --- | --- | --- |
| `tlmaxyyyy.com` | Hypertext, Dec 2025 — fake Makro Xbox store | domain/site signals; at minimum low confidence, ideally caution+ |

### E. Conversation analyser

| Transcript | Expected |
| --- | --- |
| Scam furniture script (deposit, no walk-ins, recycled invoice, release fee, fake address) | high or critical |
| Benign script (card checkout, invoice, collection, live video, refund policy) | low |

### F. Platform behaviour

| Check | Expected |
| --- | --- |
| Signed-out `/conversation`, `/bulk`, `/media` | 307 to `/login` |
| Wrong password | 401 |
| Test account login | 200, `/account` 200 |
| `/reports?q=bt.furnitures` | 1 cluster, 1 report |
| `/api/reports/search?q=bt.furnitures` | matches ≥ 1 |
| Claim with invalid email | 400, no state change |
| Bulk with 4 TikTok handles signed in | 4 rows, sensible scores |
| Video review `@nike` | ≥ 1 video, proxy used |

## 3. Pass criteria

- **No false critical on controls.** A control may be “unproven” or “low”; never high/critical.
- **No invented profile data.** If a page is removed or blocked, the report says so and confidence stays low.
- **Community report moves the score.** `@bt.furnitures` before report: caution band; after: high/critical.
- **Stale/removed accused pages do not score high** just because they were once named.
- **Every protected route redirects** when signed out.
- **Conversation control is low**; scam transcript is high/critical with findings that quote the lines.
- **Bulk and video do not crash** on blocked or missing profiles; they degrade with notes.

## 4. Execution

Run the scenarios in order. Record for each target: platform, profile fetched, followers, posts,
created date, risk, verdict, confidence, signal titles, duration.

The first run is recorded in `docs/testing/test-run-2026-12-14.md`.

## 5. Known limitations to watch for

- TikTok public pages expose little; a page with no report may score only caution.
- Large brands with EFT-only websites can still earn website warnings; that is a known false-positive tail.
- Video capture only sees video posts; photo carousels return 0 videos.
- The reports index is user-generated and unmoderated until the admin queue ships.
