# Anti-scam creators: what they teach us

Field research into the people who expose social-commerce scams in public, starting with
**Nathy (@unathigobe8)**. Based on a scrape of her 20 most recent videos and 283 comments
(13 Dec 2026), plus adjacent creators and press coverage.

Data files:

- `docs/research/unathigobe8.json` — videos, captions, stats, comments.
- `docs/research/creators-found.json` — search attempt (TikTok gates user search; use the manual
  list below).
- `scripts/scrape-tiktok-research.mjs` — re-run for any creator:
  `node scripts/scrape-tiktok-research.mjs <handle> 20`
- `scripts/find-tiktok-creators.mjs` — search probe (works only when TikTok returns user results).

---

## 1. Nathy (@unathigobe8)

| Field | Value |
| --- | --- |
| Handle | `@unathigobe8` |
| Profile | https://www.tiktok.com/@unathigobe8 |
| Followers | ~33.7K (profile bio, Dec 2026) |
| Likes | ~141.8K |
| Videos in sample | 33 total, 20 scraped |
| Format | 15–40 second screen-recorded callouts, handle in the caption, comment pinned/replied |
| Categories | Furniture and decor (dominant), perfume, fashion, general "scammer alert" |
| Monetisation | Sells perfume sets (R550 for 4; R100 for 50ml) via WhatsApp `063 974 42xx`; the anti-scam content is the audience engine |
| Report intake | Viewers comment "please check X" or "are they legit?"; she replies with a video, often "Replying to @user" |
| Strongest video | `@zenvora_furniture` — 1,999 likes, 145 comments (6 Dec 2026) |

### What she actually does

1. **Names the handle in the caption.** The accused page is tagged, so the video is discoverable
   when someone searches the scammer's name. This is the single most useful mechanic.
2. **Shows the page, not a lecture.** Screen recordings of the profile, prices, bio, WhatsApp chat
   and delivery promises.
3. **Uses the comment section as the case file.** Victims add amounts, addresses, invoices and
   what happened after payment. The comments are often more specific than the video.
4. **Answers "is X legit?" with a new video.** Demand for verification is the content pipeline.
5. **Lets legitimate sellers self-identify in the comments.** Real vendors defend their work,
   offer referrals, or explain why a price is impossible.
6. **Promotes her own product.** The trust built by exposing scams converts into perfume sales.

### Limits of the model

- **No structured database.** The knowledge lives in videos and comments, not a searchable record.
- **No appeal or correction process.** A wrongly named page has no route to respond.
- **Single-platform.** Facebook Marketplace, WhatsApp and websites are outside the record.
- **Episodic.** A page renamed after exposure disappears from the archive.
- **No cross-checking of the "legit" sellers she promotes.** Audience trust substitutes for
  verification.

These gaps are the product opportunity: same trust, but structured, cross-platform, appealable and
queryable.

---

## 2. The pattern library (from her videos and comments)

Each pattern below is a **detection signal**, not a moral judgement. Quoted lines are from public
comments in the scrape.

### A. Price impossibility

| Signal | Evidence |
| --- | --- |
| A full king bed (headboard + base + mattress) at **R3,000** with free nationwide delivery | "there's no wayyyy they're selling a headboard, base and mattress for a King bed for R3000 and they delivery nationwide" (3 likes) |
| "Their prices are too good to be true" | Top comment on the Zenvora video (70 likes) |
| Real vendors state their cost floor in the comments | "a full board alone is around R600+ so a headboard that costs the price of a board hayi" |
| **Rule:** compare against three real sellers for the same spec. A 40%+ gap is a stop sign, not a bargain. | |

### B. No physical footprint

| Signal | Evidence |
| --- | --- |
| Address does not exist | "Went to their warehouse that does not exist" (7 likes) |
| Same fake address sent hours later | "I asked for current location and I only got respond 3hrd later with the same address as on the bio" (5 likes) |
| Multiple fake addresses | "They give addresses and they all don't exist. I went to two addresses" |
| Address request answered with a phone number | "You ask for an address they give you cellphone numbers" |
| **Rule:** a real furniture business has a warehouse, a walk-in policy and a map pin. Ask for a live video walking from the street sign to the item. | |

### C. "Nationwide" as a costume

| Signal | Evidence |
| --- | --- |
| "Nationwide" used as a trust word | "If you see 'Nationwide' is a scam" (6 likes) |
| Nationwide delivery paired with an impossible price | Same R3,000 king bed comment |
| **Rule:** nationwide delivery is normal for real retailers; nationwide delivery **plus** a deposit **plus** no collection option is the pattern. | |

### D. No walk-ins, no collection

| Signal | Evidence |
| --- | --- |
| "No walk-ins" | "Prime Living, Umngeni Website ngathi I scam nawo, very cheap, no walkins" |
| Collection refused, delivery only | Common across the furniture callouts |
| **Rule:** if you cannot collect in person or send your own courier, you cannot verify the item exists. | |

### E. Follower and engagement fraud

| Signal | Evidence |
| --- | --- |
| Large follower count used as proof | "but they have over 100k followers" |
| Audience knows followers are purchasable | "They have 100k followers and still scam us. Cause u can buy follow on TikTok" |
| "Why do they all have so many followers" (5 likes) | |
| **Rule:** followers are an input, never evidence. Check following/follower ratio, comment quality and whether comments predate the last two weeks. | |

### F. Fake reviews and screenshots

| Signal | Evidence |
| --- | --- |
| Seller sends review screenshots to reassure | "Fake reviews they sent to me to reassure me almost fell for it though" |
| Reviews only exist as screenshots, not on a platform | Recurring in the comments |
| **Rule:** reviews hosted by the seller are marketing. Look for the business name on independent complaint sites and in search results outside its own domain. | |

### G. Identity reuse across "different" shops

| Signal | Evidence |
| --- | --- |
| Same invoice, cell number and company reference on a different page | "They sent me an invoice, their cell number and company ref number is exactly the same" (25 likes, about `luxury furniture 002`) |
| Pages rename after exposure | "those people change their names every day" |
| Scam network dresses as several brands | Comment thread lists Zenvora, BT Furnitures, Msholozi, Spha Furnitures, Luxury Furniture 002 |
| **Rule:** collect the payment reference, cell number and invoice footer. Reuse across handles is a network signal stronger than any single page. | |

### H. Deposit, then block

| Signal | Evidence |
| --- | --- |
| Deposit requested to "secure" the order | The Citizen's own undercover purchase from Haven Furniture Co |
| Contact stops after payment | "I got scammed by Smartnest za. they now blocked me" |
| Victim blocked after questioning | "they scammed me and blocked me" |
| **Rule:** the block is the confirmation. Any seller who blocks after a payment question is a fraud signal regardless of prior history. | |

### I. Fake urgency and fake paperwork

| Signal | Evidence |
| --- | --- |
| Countdown timers / "hurry" on fake stores | Hypertext's Makro/Xbox case (`tlmaxyyyy.com`, 28-minute timer) |
| Fake invoices, auction listings, company registration documents | Wendy Knowler's repossessed-car reporting |
| "Pay the driver before release" / transport-union rule | Ghana Obra Show case: victim paid because "transport union regulations required payment before release" |
| **Rule:** paperwork is cheap. Verify the registration number on CIPC and the address on a map, independently. | |

### J. Stolen content and stolen identity

| Signal | Evidence |
| --- | --- |
| Legitimate vendor sees their own work on a scam page | "They even steal our work … this is ridiculous" (77 likes, top comment) |
| Scammers clone a trusted journalist's account | Wendy Knowler's face and videos reused for an investment scam |
| Repossessed-car scammers photograph real auction cars | EWN / Wendy Knowler |
| **Rule:** content provenance is the highest-signal check in furniture, hair and cars. Reverse-search the video, then ask for a live walkthrough. | |

### K. The "is this legit?" demand loop

| Signal | Evidence |
| --- | --- |
| Users ask before buying | "whenever I see something I want to buy, I come to ur page first to see if they have been reported as scammers" (6 likes) |
| Users ask for alternatives | "Plz refer me to a reliable place around Johannesburg" |
| Users ask about specific pages | "isibaya decor furniture is it safe to buy from them?", "Elite Haven furniture pls check if they are legit" |
| **Rule:** verification demand is recurring and specific. A searchable answer ("not reported", "reported 4 times", "verified address") is the product. | |

### L. Post-payment behaviour

| Signal | Evidence |
| --- | --- |
| Victim realises only after paying | "I was scammed too this week. I wanted to get my daughter a sleigh bed for her birthday" |
| Victims feel shame | "gosh I feel so stupid" |
| Community warns others not to repeat | "Let us just all agree that we do not buy from stores that have no warehouse and location" (5 likes) |
| **Rule:** after payment, the only useful actions are speed (bank freeze), evidence capture and a public report. The app should route to all three. | |

---

## 3. What to build from this

| Finding | Product change |
| --- | --- |
| Handle-in-caption is how victims search | Index every reported handle, alias and renamed page; make each one a public report page |
| Comments carry the evidence | Let users submit a comment/screenshot as a report attachment, not just a free-text story |
| Invoice/ref/cell reuse signals a network | Store payment reference and phone number; cluster reports that share them |
| "No walk-ins" + deposit + nationwide is the furniture pattern | Add these as weighted checklist items and conversation rules |
| Followers are misleading | Show follower count but never let it reduce risk; show account age and following ratio |
| Fake review screenshots | Add "reviews only exist as screenshots" as a checklist signal |
| Users ask "is X legit?" | Add a search box that returns "reported / not reported / verified address" before a full scan |
| Legit sellers self-identify | Build a claim/verification path (CIPC + address + live video) so good sellers can clear their name |

---

## 4. More creators and accounts to learn from

TikTok blocks logged-out user search, so this list is assembled from public coverage and the
scrape. Each entry says what to take from them.

| Handle / source | Who | What to learn |
| --- | --- | --- |
| `@unathigobe8` (Nathy) | Community scam-caller, furniture/perfume | Handle-in-caption, comment case files, "is this legit?" demand, legit vendors in comments |
| `@wendyknowler` (Wendy Knowler) | Consumer journalist, News24 / 702 | Legal levers (ECTA s43, CPA), bank/merchant accountability, repossessed-car scam mechanics, invoice interception |
| `@thatcybersafetyguy` | Cyber-safety educator | Phishing/SMS clones (Takealot, WhatsApp OTP), how to verify a link without clicking |
| `@view4you3` (View4You) | Vehicle verification business | Auction/impounded-car scams, fake auctioneer IDs, address verification as a service |
| `@ejv_27` (EJV) | News/fraud warning creator | Banking-app fraud, approval scams, how warnings spread |
| `@katlego_kala` | Finance creator, WesBank partnership | Brand-funded scam education; fake letterhead scams |
| `@nabeelahshaikh` | Journalist | Travel scam syndicates, courtroom follow-through |
| `@shaneyvije` | Travel creator | EFT vs card chargeback, ASATA membership check, influencer promotion risk |
| `@christelle_vn` | Consumer warning creator | Courier impersonation, parcel-fee scams |
| SAFPS / Yima (`yima.org.za`) | Non-profit | Website vulnerability scoring, hotline 083 123 7226, report intake |
| Scams Directory SA (`scams-directory.com`) | Community database | Structured fields: contact details, payment method, location, amount lost, report count |
| CheckJobScam (`checkjobscam.co.za`) | Job-scam database | Impersonated-brand pages, report counts, "how the real organisation hires" |
| The Citizen / Hypertext / GroundUp / EWN | Press | Documented case files with amounts, domains and syndicate tracing |

### What each does better than us

- **Nathy:** speed, local names, community trust, comment-level evidence.
- **Wendy Knowler:** legal authority and follow-through with banks and regulators.
- **View4You:** physical verification and company-document checks.
- **SAFPS/Yima:** official reporting channel and hotline.
- **Scams Directory / CheckJobScam:** structured, searchable incident records.
- **Press:** narrative and accountability.

### What none of them do

- Cross-platform identity resolution (same seller on TikTok, Facebook, WhatsApp, website).
- Content-provenance scoring at scale.
- A seller-side appeal and verification path.
- A machine-readable risk score that a marketplace or bank can consume.

---

## 5. Named pages in the sample (for seed data)

These are the handles and page names that appear in the videos or comments. Treat them as
**reports to verify**, not proven findings. Several are already renamed or removed.

| Name / handle | Source | Note |
| --- | --- | --- |
| `@zenvora_furniture` | Video caption | Strongest case: 1,999 likes, 145 comments, R3,000 king bed |
| `@Michael SmartInterior PTY(LTD)` | Video caption | 1,059 likes, 70 comments |
| `@furniture.centre33` | Video caption | 513 likes, 73 comments; victim visited a non-existent warehouse |
| `@Vukona2386` | Video caption | 255 likes |
| `@nomfundofashionglam2` | Video caption | Fashion, 212 likes |
| `@umzicrafts.furniture` | Video caption | 125 likes |
| `@mastercraft.projects` | Video caption | 64 likes |
| `Josephmasangane700` | Video caption | 40 likes |
| `@brettnerllg` | Video caption | 30 likes |
| `@ScentPlugWholesale` | Press / profile | Perfume; R23,264.92 lost |
| `@furniturestudio8` | Press / profile | 1,334 likes, 142 comments |
| `Luxury Furniture 002` | Comment (25 likes) | Same invoice, cell and company ref as another page |
| `BT Furnitures` | Comment | Named as a scam |
| `Mzansi Revamps Ground Company` | Comment | Named as a scam |
| `Msholozi and Interior Design` | Comment | Named as a scam |
| `Spha Furnitures` | Comment | Named as a scam |
| `Smartnest za` | Comment | Blocked the victim after payment |
| `Ak Home Furniture.24` | Comment | Victim blocked |
| `Lillyrunsjhb` | Comment | Victim report |
| `Prime Living / Umngeni` | Comment | Very cheap, no walk-ins |
| `Haven Furniture Co` (`@havenfurnitureco`) | The Citizen | Reporter paid a deposit, then was blocked; not CIPC registered |
| `Master Jay Furniture` / `Mr UK Furnitures` | Obra Show (Ghana) | Same operation, renamed after exposure |
| `tlmaxyyyy.com` | Hypertext | Fake Makro/Xbox store, 28-minute timer |

The rename pattern in the last three rows is the important one: the name is disposable, the
payment details and phone numbers are not.

---

## 6. Scraper notes

`scripts/scrape-tiktok-research.mjs`:

- Headless Chromium through the Oxylabs residential proxy.
- Captures the profile `item_list` XHR (the DOM does not embed the videos).
- Fetches up to 4 pages of comments per video from TikTok's public comment endpoint inside the
  page context, using the full web parameter set.
- Writes `docs/research/<handle>.json` with captions, stats and sorted comments.

Re-run for any creator:

```bash
node scripts/scrape-tiktok-research.mjs unathigobe8 20
node scripts/scrape-tiktok-research.mjs wendyknowler 10
```

The script is research tooling, not part of the web app. Keep it public-page-only.
