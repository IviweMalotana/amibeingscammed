# The cost of social-commerce fraud

**Proof of need for a seller-verification layer.** Global first, with South Africa as the
deep-dive market. Categories: hair and beauty, furniture and home goods, used vehicles. Channels:
Instagram, TikTok, Facebook, WhatsApp and the websites they link to.

> Figures are the latest public data as of December 2026. Estimates are labelled **[estimate]**
> and show their arithmetic, so any assumption can be replaced with measured data later.

---

## 1. Executive summary

- **Global scam losses: US$442bn** across 42 markets in the 12 months to March 2025 (GASA,
  *Global State of Scams 2025*). Roughly **23% of adults lost money**.
- **The United States alone:** **US$20.877bn** reported to the FBI's IC3 in 2025, up 26% on 2024,
  across 1,008,597 complaints (average loss ~US$20,700). The FTC logged a record **US$15.9bn**
  from about 3 million reports.
- **Social media is now the costliest contact channel.** Nearly **30%** of Americans who lost money
  in 2025 said the scam started on social media, for **US$2.1bn** in reported losses, an
  **eightfold rise since 2020**. **Shopping scams were the most reported social-media scam**, at
  more than **40%** of victims. Facebook produced the largest losses, ahead of WhatsApp and
  Instagram (FTC, April 2026).
- **South Africa:** **77%** of adults encountered a scam in the last year, **42%** lost money, and
  the average loss per victim was **R2,563.90**; extrapolated annual consumer loss is
  **~R36bn / US$2.3bn**. Reported digital banking crime alone was **R2.4bn** across 110,074
  incidents (SABRIC 2025).
- **The vulnerable categories are the same everywhere:** high-ticket, visual, deposit-first
  purchases from an account with no verifiable legal identity. Hair, furniture and used cars are
  the purest examples.

**The gap:** existing tools check whether a *website* looks safe. Almost none check whether the
*seller* is real: whether the video belongs to someone else, whether the payment rail removes
recovery, and whether the DM script matches a known scam. That is the product.

---

## 2. Global loss estimates

| Market | Reported loss | Year | Source |
| --- | --- | --- | --- |
| 42 countries (survey) | **US$442bn** | 2025 | GASA *Global State of Scams 2025* |
| Africa (survey, 4,000 adults) | **US$57.8bn**; 41% lost money, avg US$660 | 2025 | GASA *State of Scams in Africa 2025* |
| United States (IC3 complaints) | **US$20.877bn**, 1,008,597 complaints | 2025 | FBI IC3 2025 |
| United States (FTC reports) | **US$15.9bn**, ~3m reports | 2025 | FTC Consumer Sentinel |
| United States, social-media origin | **US$2.1bn**; ~30% of victims | 2025 | FTC Data Spotlight, Apr 2026 |
| Europe (survey) | avg **US$2,735** per victim; 42% targeted more than once | 2025 | GASA Europe |
| South Africa (survey) | **R2.56k** avg per victim; **~R36bn** extrapolated | 2025 | GASA SA / Scamstats |
| South Africa (bank reports) | **R2.4bn** digital banking crime | 2025 | SABRIC |

**Important:** reported losses are a floor, not a ceiling. Most victims never report, especially
where the amount is small or the shame is high. GASA's survey method captures some of that
unreported mass; police and regulator data capture very little of it.

### Why social media is the vector

The FTC's 2025 data is the clearest evidence yet:

- Social media overtook every other contact method for reported losses.
- **Shopping scams were the most reported** social-media scam type; more than 40% of victims had
  ordered something they saw in an ad or post.
- Facebook was the single largest source, ahead of WhatsApp and Instagram.
- Losses were up **eightfold since 2020**.

This is not a payments problem that banks can fix. It is a **trust problem at the point of
discovery**.

---

## 3. The three categories

### Hair, wigs and extensions

| Market | Size | Note |
| --- | --- | --- |
| South Africa | **R1.8bn (2021) → ~R4bn by 2030**; US$241.8m in 2025, 10.6% CAGR | Almost entirely Instagram/TikTok/WhatsApp-led |
| Global | Tens of billions; Africa, US and UK are the largest consumer pools | Content is trivially copied across borders |

The signature fraud: a local page republishes a legitimate foreign creator's reels, prices a
"30-inch body wave" below market, takes an EFT or eWallet deposit, then blocks the buyer. The
product never existed. The content is the entire shopfront, which is why **content provenance** is
the highest-signal check in this vertical.

### Furniture and home goods

| Market | Size | Note |
| --- | --- | --- |
| South Africa (indoor furniture) | **≈R23bn** (Euromonitor) | Facebook Marketplace deposit scams; police alerts in 2025 |
| Global home furnishings | Hundreds of billions | Same playbook: catalogue photos, "moving out this weekend", full EFT before delivery |

Furniture adds a second variant: the seller *does* have a cheap item, takes payment for a premium
one, and delivers something unusable. That is a quality fraud rather than a pure disappearance, but
it lands in the same loss pool.

### Used vehicles

| Market | Size | Note |
| --- | --- | --- |
| South Africa | **R160.1bn**, 383,410 units in 2025 (+7% y/y) | SAPS has repeatedly warned about social-media car ads and upfront deposits |
| Global | Used-car transactions are a multi-trillion-dollar flow | Deposit-to-secure scams, fake papers, "inspection welcome" bait |

Cars are the highest loss per incident. A R5,000–R50,000 "deposit to hold it" is small relative to
the car, which is exactly why it works. The victim only discovers the address is empty when they
arrive.

### The unifying mechanic

| Stage | Hair | Furniture | Vehicles |
| --- | --- | --- | --- |
| Content | Foreign creator's reels | Real store's catalogue | A car the seller does not own |
| Trust | Bought followers, "verified" badge | Real address and phone number | Fake registration papers |
| Urgency | "Last one" | "Moving out this weekend" | "Below book, deposit holds it" |
| Payment | 50% EFT deposit | Full EFT for delivery | R5k–R50k deposit |
| Exit | Block and rename | Block and repost | Empty address |

One scoring engine covers all three. Only the category weights and checklist wording change.

---

## 4. Where the money goes, and why recovery fails

1. **Deposit-first selling.** Payment precedes inspection, title transfer or delivery.
2. **Irreversible rails.** Manual EFT, eWallet, Cash Send, Zelle, bank transfer, Wise, crypto.
   Card chargebacks, the one consumer protection that works, are absent by design.
3. **Zero-cost inventory.** The item does not exist, or is not the seller's. Gross margin is ~100%.

### The bank's honest answer

Victims post the same message to banks everywhere: *"You can see the transfer, why can't you take
it back?"* The answer is structural:

- Once a credit transfer clears, **the recipient owns the money**. A bank cannot debit it back
  without consent or a court order.
- Cash-like rails (eWallet, Cash Send, Zelle, crypto) are designed to be final.
- Banks can freeze on a fraud report, but by then funds are withdrawn or layered through mules.
- Recovery depends on **speed (24–72 hours)**, a criminal case number, and the receiving bank's
  willingness to act, not on the sender's bank.
- In South Africa the Ombudsman for Banking Services has long held that money in the recipient's
  account belongs to them; the bank cannot simply reverse it.

**Implication:** prevention before payment captures almost all of the value. Recovery is a
low-yield, high-friction market.

---

## 5. Costs beyond the cash

- **Mental health:** 77% of South African victims said the experience affected their wellbeing
  (GASA SA 2025). Shame suppresses reporting, which suppresses the data that would protect the
  next buyer.
- **Repeat victimisation:** 53% of South African victims who lost money were scammed more than
  once. A successful scam marks a person as reachable.
- **Bank operations:** fraud teams, call centres, chargeback handling and mule-account controls
  are a permanent cost centre.
- **Platform trust:** social commerce growth depends on buyers believing the seller is real. Fraud
  is a tax on the whole channel.
- **Police and courts:** case volumes are unmanageable; most deposit scams are never investigated.
- **Legitimate sellers:** they pay for verification, escrow fees and lost sales because buyers
  have learned to distrust DMs.

---

## 6. What a verification layer could save

### South Africa (bottom-up estimate)

| Category | Annual market | Social/DM share | Fraud-affected share | Fraud exposure | Prevention rate | **Loss avoided** |
| --- | --- | --- | --- | --- | --- | --- |
| Hair & wigs | R4.0bn | 80% = R3.2bn | 8% = R256m | **R256m** | 25% | **R64m** |
| Furniture | R23bn | 12% = R2.76bn | 4% = R110m | **R110m** | 20% | **R22m** |
| Used cars | R160bn | 25% = R40bn | 1.5% = R600m | **R600m** | 15% | **R90m** |
| Other social commerce | R28bn | 100% | 2% = R560m | **R560m** | 10% | **R56m** |
| **Total** | | | | **≈R1.53bn** | | **≈R232m** |

### Global (top-down sanity check)

- Global social commerce GMV is estimated in the **US$1–2tn** range for 2025. **[estimate]**
- Assume **1–3%** of social-commerce value is lost to non-delivery and deposit fraud:
  **US$10–60bn** a year.
- Assume a verification layer prevents **5–15%** of that: **US$0.5–9bn** a year.
- The US alone reports **US$2.1bn** from social-media-origin scams, with shopping the most
  reported type. Even a 10% reduction is **US$210m** a year in one market.

The point is not the precision. It is the order of magnitude: **a nine-figure annual problem in
South Africa, a ten-figure one globally**, sitting inside channels that are still growing at
double digits.

### Revenue models

| Line | Model | Benchmark |
| --- | --- | --- |
| Consumer subscription | R29–R49/month, unlimited checks | Aqerra Pro R49/month |
| Per-check / WhatsApp | R2–R5 per verification, credit bundles | Aqerra credits |
| B2B API | Per-call for marketplaces, insurers, banks, telcos | Fraud-SaaS pricing |
| Marketplace / PSP partnership | Revenue share on protected transactions | Trust-and-safety vendor model |
| Data and reports | Anonymised fraud intelligence | SABRIC-style reporting |

A 1% trust fee on 0.5% of South Africa's R28bn social-commerce market is **~R140m/year** before
subscriptions. The consumer tier is the wedge; the B2B trust fee is the business.

---

## 7. Competition

### Global

| Player | What it does | Gap |
| --- | --- | --- |
| **ScamAdviser** | Website trust scores, huge SEO footprint | Website-only, ad-supported, widely criticised for false positives |
| **Gridinsoft / Scam-Detector** | Domain and site reputation | Same limitation |
| **Sift, Forter, Riskified, Feedzai** | Enterprise transaction fraud | Sell to banks and merchants, not buyers; no content provenance |
| **Google Safe Browsing / VirusTotal / AbuseIPDB** | Infrastructure threat feeds | Inputs, not a consumer product |
| **Platform-native** | Marketplace ratings, TikTok Shop protections, Meta badges | Single-platform, gameable, absent from DM/WhatsApp deals |
| **Callout accounts** | "Exposé" pages naming scammers | Unstructured, defamation-prone, no appeal or scoring |

### South Africa

| Player | What it does | Model | Gap vs. us |
| --- | --- | --- | --- |
| **Aqerra** | Website, phone, email, SMS, bank-detail and address checks; 90+ feeds; WhatsApp bot | Free tier, **Pro R49/mo**, credits | Generic infrastructure checks; no stolen-video detection, no conversation scoring, not category-native |
| **CheckAScam.co.za** | URL/phone/email/message checks; footprint scanner | Free | Surface-level; no social identity or content |
| **Yima (SAFPS)** | Free website vulnerability scanner, hotline 083 123 7226, reporting | Non-profit | Security headers and vulns; no seller identity or payment behaviour |
| **Banks / SAFPS** | Fraud databases, hotlines | Free to consumers | Reactive; not at the point of discovery |

### The wedge

1. **Content provenance.** Reverse-search the seller's video and surface the likely original
   creator. Invisible to every generic checker, and the highest-signal test in hair, furniture and
   cars.
2. **Conversation scoring.** Turn the DM script into a weighted, explainable risk read. No crawler
   can see this.
3. **Category-native.** Payment patterns, urgency scripts and price-too-good checks tuned per
   vertical.
4. **WhatsApp-first.** Meet the buyer where the deal happens.

**Defensibility:** scraping is copyable. A labelled incident graph built from community reports and
confirmed outcomes is not. That compounds with every scan.

---

## 8. Risks to price in

- **Defamation and liability.** Calling a seller a scammer is legally risky. Stay at "risk
  indicators", publish the method, offer corrections, never say "safe to pay".
- **Platform terms and blocking.** Logged-out scraping is fragile. Use permitted sources,
  user-submitted screenshots and official APIs; keep the checklist as the fallback.
- **False positives.** New legitimate sellers with EFT-only checkout look risky. Confidence
  scoring and human-readable evidence are the mitigation.
- **POPIA / GDPR.** Personal data of sellers and reporters needs a lawful basis, retention limits
  and deletion.
- **Report poisoning.** Competitors can file fake reports. Rate-limit, moderate and require
  evidence before reports affect public scores.
- **Do not sell recovery.** Prevention is defensible; promising refunds invites regulatory and
  reputational trouble.

---

## 9. Evidence pack (quotable lines)

- "Social media was the costliest fraud contact method in 2025 and reported losses increased
  eightfold since 2020." — FTC, April 2026.
- "Nearly 30% of people who reported losing money to a scam said that it started on social media,
  with reported losses reaching $2.1 billion." — FTC, April 2026.
- "Shopping scams were the most reported type of social media scam last year, with more than 40% of
  people who lost money... reporting that they ordered something they saw in a social media ad."
  — FTC, April 2026.
- "Reported losses climbed 26% to almost $20.9 billion" — FBI IC3 2025.
- "77% of South African adults encountered a scam in the last 12 months; 42% lost money; average
  loss R2,563.90." — GASA *State of Scams in South Africa 2025*.
- "Digital banking crime losses increased to R2.4 billion in 2025, across 110,074 incidents." —
  SABRIC 2025.
- "Once money is in the recipient's account, it belongs to them; the bank cannot simply take it
  back without a court order." — Ombudsman for Banking Services, as reported in SA media.

---

## 10. Sources

- GASA, *Global State of Scams 2025*; *State of Scams in Africa 2025*; *State of Scams in South
  Africa 2025* — gasa.org
- FBI Internet Crime Complaint Center, *2025 Internet Crime Report* — ic3.gov
- US Federal Trade Commission, *New FTC Data Show People Have Lost Billions to Social Media Scams*
  (April 2026) and Consumer Sentinel data — ftc.gov
- SABRIC, *2025 Annual Banking Crime Statistics Report* — sabric.co.za
- Scamstats, *South Africa scam statistics 2025* — scamstats.org/country/za
- TransUnion Africa, *H2 2025 Top Fraud Trends*; *H1 2025 Digital Fraud Trends* —
  transunionafrica.com
- World Wide Worx / Mastercard, *Online Retail in South Africa 2025* — mastercard.com newsroom
- SABC News, *SA consumers lose R2 billion to online scams*
- SAPS / SAnews and IOL reporting on social-media vehicle and furniture deposit scams (2025)
- Grand View Research, *South Africa Hair Wigs and Extensions Market*
- Euromonitor via Business Day, South African indoor furniture market ≈R23bn
- Lightstone / TimesLIVE, *SA used car sales top R160bn in 2025*
- MyBroadband / Ombudsman for Banking Services on EFT irreversibility; SD Law, *EFT scam in South
  Africa: what to do in 24–72 hours*
- Aqerra (aqerra.co.za), CheckAScam (checkascam.co.za), Yima/SAFPS (yima.org.za), ScamAdviser
