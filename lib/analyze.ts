import { isSocialHost } from "./parse";
import type {
  DomainSummary,
  NormalizedInput,
  ProfileSummary,
  ReportEntry,
  ScanResult,
  Signal,
  WebsiteSummary,
} from "./types";
import { checkPhone } from "./sources/phone";

const STOP_WORDS = new Set([
  "hair",
  "wigs",
  "wig",
  "sa",
  "za",
  "co",
  "shop",
  "store",
  "official",
  "the",
  "africa",
  "south",
  "online",
  "boutique",
  "luxe",
  "beauty",
]);

function daysSince(iso?: string): number | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return Math.max(0, Math.round((Date.now() - date.getTime()) / 86_400_000));
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function domainMatchesHandle(handle: string, domain: string): boolean {
  const domainName = domain.split(".")[0];
  if (compact(domainName).includes(compact(handle)) || compact(handle).includes(compact(domainName))) {
    return true;
  }
  const handleTokens = new Set(tokens(handle));
  return tokens(domainName).some((token) => handleTokens.has(token));
}

const BIO_FOREIGN =
  /\+(?!27\b)(1|44|234|86|92|91|971|254|263|260|258)\b|\b(USD|GBP|EUR|NGN|INR|AED)\b|[$£€₦₹]/i;

export interface AnalyzeContext {
  input: NormalizedInput;
  profile?: ProfileSummary;
  website?: WebsiteSummary;
  domain?: DomainSummary;
  reports: ReportEntry[];
  reportsChecked: boolean;
  startedAt: string;
  durationMs: number;
  sourcesOk: string[];
  sourcesFailed: string[];
}

export function analyze(context: AnalyzeContext): ScanResult {
  const { input, profile, website, domain, reports, reportsChecked } = context;
  const signals: Signal[] = [];
  const add = (signal: Signal) => signals.push(signal);

  // ---------- Identity & profile ----------
  if (profile) {
    if (!profile.fetched) {
      add({
        id: "profile-unavailable",
        category: "identity",
        severity: "low",
        title: "Public profile could not be read",
        detail:
          profile.note ??
          "The platform limited what we could see without logging in. We could not independently confirm the account's age, size or history.",
        source: "auto",
        advice: "Use the seller checklist below — it is designed for exactly this situation.",
      });
    } else {
      if (profile.followers !== undefined) {
        if (profile.followers < 100) {
          add({
            id: "followers-tiny",
            category: "identity",
            severity: "high",
            title: "Very small audience for a trading business",
            detail: `Only about ${profile.followers.toLocaleString("en-ZA")} followers. Established hair vendors usually have a visible customer base and repeat buyers.`,
            evidence: `Followers: ${profile.followers.toLocaleString("en-ZA")}`,
            source: "auto",
          });
        } else if (profile.followers >= 1_000 && (profile.posts ?? 0) >= 30) {
          add({
            id: "audience-established",
            category: "identity",
            severity: "positive",
            title: "Established audience and posting history",
            detail: `${profile.followers.toLocaleString("en-ZA")} followers and ${profile.posts?.toLocaleString("en-ZA")} posts. Followers can be bought, so treat this as one signal only.`,
            source: "auto",
          });
        }
      }

      if (
        profile.followers !== undefined &&
        profile.following !== undefined &&
        profile.following > 2_000 &&
        profile.following > profile.followers * 3
      ) {
        add({
          id: "follow-ratio",
          category: "identity",
          severity: "medium",
          title: "Mass-following pattern",
          detail: `Following ${profile.following.toLocaleString("en-ZA")} accounts while only ${profile.followers.toLocaleString("en-ZA")} follow back. This is typical of bought or spam accounts.`,
          evidence: `Following: ${profile.following.toLocaleString("en-ZA")}`,
          source: "auto",
        });
      }

      if (profile.posts !== undefined && profile.posts < 6) {
        add({
          id: "few-posts",
          category: "identity",
          severity: "medium",
          title: "Very little posting history",
          detail: `Only ${profile.posts} public post${profile.posts === 1 ? "" : "s"}. Scam pages are often freshly built and abandoned after a few weeks.`,
          evidence: `Posts: ${profile.posts}`,
          source: "auto",
        });
      }

      if (!profile.bio || profile.bio.trim().length < 12) {
        add({
          id: "empty-bio",
          category: "identity",
          severity: "low",
          title: "No meaningful profile bio",
          detail: "There is almost no business information on the profile to verify.",
          source: "auto",
        });
      } else if (BIO_FOREIGN.test(profile.bio)) {
        add({
          id: "bio-foreign",
          category: "content",
          severity: "medium",
          title: "Profile bio points outside South Africa",
          detail:
            "The bio contains a foreign phone code, currency or country reference. That is not proof of fraud, but it matters when the seller is presenting as a local SA business.",
          evidence: profile.bio.slice(0, 180),
          source: "auto",
          advice: "Ask which South African city they ship from and request a live video at the physical address.",
        });
      }

      if (profile.region && profile.region.toUpperCase() !== "ZA") {
        add({
          id: "region-foreign",
          category: "content",
          severity: "high",
          title: `Account region is ${profile.region}, not South Africa`,
          detail:
            "Platform region data suggests the account was created or is operated outside South Africa. For a page selling hair to South Africans, this is a strong stolen-content or reseller signal.",
          evidence: `Reported region: ${profile.region}`,
          source: "auto",
          advice:
            "Ask for a live video showing a local address or courier receipt. Verify the bank account name against a CIPC registration.",
        });
      }

      const age = daysSince(profile.createdAt);
      if (age !== undefined) {
        if (age < 90) {
          add({
            id: "account-young",
            category: "identity",
            severity: "high",
            title: "Account is less than 90 days old",
            detail: `The account was created about ${age} days ago. Most hair-vendor scam pages are burned and replaced within weeks.`,
            evidence: `Created: ${new Date(profile.createdAt as string).toLocaleDateString("en-ZA")}`,
            source: "auto",
          });
        } else if (age < 365) {
          add({
            id: "account-under-year",
            category: "identity",
            severity: "low",
            title: "Account is less than a year old",
            detail: `The account was created about ${age} days ago, so it has limited trading history.`,
            source: "auto",
          });
        }
      }

      if (profile.verified) {
        add({
          id: "platform-verified",
          category: "identity",
          severity: "positive",
          title: "Platform verification badge",
          detail:
            "The account has a platform verification badge. Note that paid Meta verification checks an ID, not whether the business is honest.",
          source: "auto",
        });
      }
    }
  } else if (!input.domain) {
    add({
      id: "no-target-data",
      category: "identity",
      severity: "low",
      title: "No public profile or website data was available",
      detail: "We could not collect independent evidence about this seller from the details provided.",
      source: "auto",
      advice: "Paste the full profile link, add their website, and complete the checklist.",
    });
  }

  if (input.handle) {
    const handle = input.handle;
    const numericSuffix = /\d{4,}$/.test(handle);
    const randomLooking = /^[a-z]{4,}\d{3,}$/i.test(handle) && !/(hair|wig|lace|frontal|beauty)/i.test(handle);
    if (numericSuffix || randomLooking) {
      add({
        id: "handle-pattern",
        category: "identity",
        severity: "low",
        title: "Handle looks auto-generated",
        detail:
          "Handles ending in long number strings are often disposable accounts created in bulk. It is a weak signal on its own.",
        evidence: `@${handle}`,
        source: "auto",
      });
    }
  }

  // ---------- Website & domain ----------
  const socialOnly = Boolean(profile) && !input.domain;
  if (socialOnly) {
    add({
      id: "no-website",
      category: "website",
      severity: "low",
      title: "Social-only seller — no website was available to inspect",
      detail:
        "Many legitimate small vendors sell only through social media, so this is not proof of fraud. But it removes the paper trail a website provides.",
      source: "auto",
      advice: "Ask for a business address, CIPC number and a card checkout link.",
    });
  }

  if (website) {
    if (!website.fetched) {
      add({
        id: "site-unreachable",
        category: "website",
        severity: "low",
        title: "Website could not be inspected",
        detail: website.note ?? "The site did not return a readable page.",
        source: "auto",
      });
    } else {
      if (!website.https) {
        add({
          id: "no-https",
          category: "website",
          severity: "high",
          title: "Website does not use HTTPS",
          detail:
            "The checkout or contact form is not encrypted. Legitimate stores almost always use HTTPS, especially where payment details are entered.",
          evidence: website.finalUrl,
          source: "auto",
        });
      }

      if (website.ewalletOnly) {
        add({
          id: "ewallet-only",
          category: "payment",
          severity: "critical",
          title: "Payment is eWallet / Cash Send only",
          detail:
            "Cash Send and eWallet transfers are effectively untraceable and irreversible. This is a preferred rail for fraud because there is no chargeback and often no verified account name.",
          evidence: website.paymentProviders.join(", "),
          source: "auto",
          advice: "Do not send money this way. Insist on card checkout or a protected marketplace.",
        });
      } else if (website.eftOnly) {
        add({
          id: "eft-only",
          category: "payment",
          severity: "high",
          title: "Website takes manual EFT only",
          detail:
            "There is no card checkout or buyer-protected payment rail on the site. Once an EFT clears, your bank cannot reverse it.",
          evidence: website.paymentProviders.join(", "),
          source: "auto",
          advice:
            "Ask for a PayFast, Yoco, Ozow, Peach or Shopify checkout link before paying.",
        });
      }

      if (website.cardCheckout) {
        add({
          id: "card-checkout",
          category: "payment",
          severity: "positive",
          title: "Card or provider checkout detected",
          detail: `The site appears to use: ${website.paymentProviders.filter((provider) => provider !== "Manual EFT").join(", ")}. A provider checkout gives you a dispute route.`,
          source: "auto",
        });
      }

      if (website.noRefunds) {
        add({
          id: "no-refunds",
          category: "payment",
          severity: "high",
          title: "Site states no refunds or no returns",
          detail:
            "A blanket no-refund policy removes your only remedy if the item never arrives. Under the Consumer Protection Act, consumers generally have rights that a site cannot simply sign away.",
          source: "auto",
          advice: "Ask in writing what happens if the item is not delivered.",
        });
      } else if (website.fetched && !website.returnsPolicy && !website.refundPolicy) {
        add({
          id: "no-returns-policy",
          category: "website",
          severity: "medium",
          title: "No returns or refund policy found",
          detail: "The site does not explain what happens if the order is wrong, damaged or never delivered.",
          source: "auto",
        });
      }

      if (website.returnsPolicy || website.refundPolicy) {
        add({
          id: "returns-policy",
          category: "website",
          severity: "positive",
          title: "Returns or refund policy published",
          detail: "The site publishes a policy you can hold them to.",
          source: "auto",
        });
      }

      if (website.physicalAddress) {
        add({
          id: "physical-address",
          category: "identity",
          severity: "positive",
          title: "Physical address published",
          detail: "A street address in South Africa is listed on the site. Verify it on Google Maps before relying on it.",
          source: "auto",
        });
      } else if (website.fetched) {
        add({
          id: "no-address",
          category: "identity",
          severity: "low",
          title: "No physical address found",
          detail: "The site does not publish a street address, which makes follow-up difficult if something goes wrong.",
          source: "auto",
        });
      }

      if (website.companyReg) {
        add({
          id: "cipc-number",
          category: "identity",
          severity: "positive",
          title: "CIPC registration number published",
          detail: `Registration number ${website.companyReg} appears on the site. Verify it yourself on the CIPC portal and compare the registered name to the bank account.`,
          evidence: website.companyReg,
          source: "auto",
        });
      }

      if (!website.companyReg) {
        add({
          id: "no-cipc",
          category: "identity",
          severity: "low",
          title: "No CIPC registration number found",
          detail:
            "Many small South African sellers are not registered, so this is common. It still means there is no registered entity to trace.",
          source: "auto",
        });
      }

      if (website.emails.some((email) => /@(gmail|yahoo|outlook|hotmail|icloud)\./i.test(email))) {
        add({
          id: "free-email",
          category: "identity",
          severity: "low",
          title: "Contact uses a free email address",
          detail:
            "A Gmail/Yahoo address is normal for small vendors, but it is not tied to a domain or registered business.",
          evidence: website.emails.join(", "),
          source: "auto",
        });
      }

      if (website.foreignCurrency.length || website.foreignPhoneCodes.length) {
        add({
          id: "site-foreign",
          category: "content",
          severity: "medium",
          title: "Site contains foreign currency or phone details",
          detail: `Found: ${[...website.foreignCurrency, ...website.foreignPhoneCodes].join(", ")}. This can indicate a template, dropshipping operation or an operator outside South Africa.`,
          source: "auto",
        });
      }

      if (website.foreignScript) {
        add({
          id: "site-foreign-script",
          category: "content",
          severity: "high",
          title: "Site contains Chinese or Cyrillic text",
          detail:
            "Foreign-language text on a South African hair store often points to a copied template or a dropshipping catalogue rather than local stock.",
          source: "auto",
        });
      }

      if (website.urgencyLanguage) {
        add({
          id: "site-urgency",
          category: "behaviour",
          severity: "low",
          title: "Urgency marketing on the site",
          detail: "Phrases like 'limited stock' or 'order now' are used to rush buyers past verification.",
          source: "auto",
        });
      }

      if (website.depositRequested) {
        add({
          id: "deposit-requested",
          category: "payment",
          severity: "low",
          title: "Deposit or part-payment requested",
          detail:
            "Deposits are normal in this industry, but they are also how scammers take money without shipping. Pay only a deposit you can afford to lose, and get the balance terms in writing.",
          source: "auto",
        });
      }

      const humanHair = /human\s?hair|hd\s?lace|raw\s?hair|virgin\s?hair|frontal|closure/i.test(
        `${website.title ?? ""} ${website.description ?? ""} ${website.textExcerpt ?? ""}`,
      );
      const cheapest = website.prices.length ? Math.min(...website.prices) : undefined;
      if (humanHair && cheapest !== undefined && cheapest < 900) {
        add({
          id: "price-floor",
          category: "content",
          severity: "high",
          title: "Human-hair pricing looks unrealistically low",
          detail: `The lowest price found was about R${cheapest.toLocaleString("en-ZA")}. Genuine human-hair lace units normally cost several times that. Reputable sellers do run specials, so confirm the exact specification and length.`,
          evidence: `Lowest detected price: R${cheapest.toLocaleString("en-ZA")}`,
          source: "auto",
        });
      }

      if (website.whatsapp && website.phones.length === 0 && website.emails.length === 0) {
        add({
          id: "whatsapp-only",
          category: "website",
          severity: "medium",
          title: "WhatsApp is the only contact channel",
          detail:
            "There is no email, phone number or contact form on the site. WhatsApp-only support is harder to trace and easy to disappear from.",
          source: "auto",
        });
      }

      const titleAndText = `${website.title ?? ""} ${website.textExcerpt ?? ""}`.toLowerCase();
      if (/domain (is )?for sale|buy this domain|parked domain/.test(titleAndText)) {
        add({
          id: "parked-domain",
          category: "website",
          severity: "high",
          title: "Domain appears parked or for sale",
          detail: "The website is not an active store.",
          source: "auto",
        });
      }

      if (website.socials.length > 0) {
        add({
          id: "site-socials",
          category: "social",
          severity: "positive",
          title: "Social profiles linked from the site",
          detail: `Linked: ${website.socials.slice(0, 3).join(", ")}. Use these to cross-check the same content and audience.`,
          source: "auto",
        });
      }
    }
  }

  if (domain && !isSocialHost(domain.domain)) {
    const age = domain.ageDays;
    const crtOnly = domain.registrationSource === "crt.sh";
    if (age !== undefined) {
      if (age < 30) {
        add({
          id: "domain-very-young",
          category: "website",
          severity: "critical",
          title: "Domain was registered less than 30 days ago",
          detail: `${domain.domain} is about ${age} days old${
            crtOnly ? " based on the earliest certificate we could find" : ""
          }. Fraud stores are typically stood up shortly before a campaign and abandoned within weeks.`,
          evidence: `First seen: ${new Date(domain.createdAt as string).toLocaleDateString("en-ZA")}`,
          source: "auto",
        });
      } else if (age < 90) {
        add({
          id: "domain-young",
          category: "website",
          severity: "high",
          title: "Domain is less than 90 days old",
          detail: `${domain.domain} is about ${age} days old${crtOnly ? " based on certificate history" : ""}. That is a short trading history for a store taking EFT payments.`,
          source: "auto",
        });
      } else if (age < 365) {
        add({
          id: "domain-under-year",
          category: "website",
          severity: "low",
          title: "Domain is less than a year old",
          detail: `${domain.domain} is about ${age} days old, so there is limited history behind it.`,
          source: "auto",
        });
      } else if (age >= 730) {
        add({
          id: "domain-established",
          category: "website",
          severity: "positive",
          title: "Domain has multi-year history",
          detail: `${domain.domain} has existed for about ${Math.round(age / 365)} years. Domains can still be sold or hijacked, but longevity is a positive signal.`,
          source: "auto",
        });
      }
    }

    if (domain.hasDmarc) {
      add({
        id: "dmarc",
        category: "website",
        severity: "positive",
        title: "Email authentication (DMARC) configured",
        detail: "The domain has a DMARC record, which is typical of a properly maintained business domain.",
        source: "auto",
      });
    }
  }

  if (input.handle && input.domain && !isSocialHost(input.domain)) {
    if (!domainMatchesHandle(input.handle, input.domain)) {
      add({
        id: "handle-domain-mismatch",
        category: "identity",
        severity: "low",
        title: "Store domain does not match the social handle",
        detail: `@${input.handle} is linked to ${input.domain}. Mismatches are common but also used by copycats and dropshippers.`,
        evidence: `${input.handle} → ${input.domain}`,
        source: "auto",
      });
    }
  }

  // ---------- Phone supplied by the user ----------
  if (input.phone) {
    const phone = checkPhone(input.phone);
    if (phone.countryCode && phone.countryCode !== "+27") {
      add({
        id: "phone-foreign",
        category: "identity",
        severity: "medium",
        title: "Phone number is not South African",
        detail: `${phone.raw} appears to be a ${phone.country} number. Confirm where the business operates and who owns the bank account.`,
        source: "auto",
      });
    } else if (!phone.valid) {
      add({
        id: "phone-invalid",
        category: "identity",
        severity: "low",
        title: "Phone number format is invalid",
        detail: phone.note,
        source: "auto",
      });
    }
  }

  // ---------- Community reports ----------
  if (reports.length > 0) {
    add({
      id: "community-reports",
      category: "community",
      severity: "critical",
      title: `${reports.length} community scam report${reports.length === 1 ? "" : "s"} on file`,
      detail: `Buyers have reported problems with this seller. Latest: "${reports[0].story.slice(0, 160)}${reports[0].story.length > 160 ? "…" : ""}"`,
      evidence: `Reported ${new Date(reports[0].createdAt).toLocaleDateString("en-ZA")}${reports[0].amount ? ` · ${reports[0].amount}` : ""}`,
      source: "community",
      advice: "Do not pay. Add your own evidence to the report if you have been targeted.",
    });
  } else if (reportsChecked) {
    add({
      id: "no-community-reports",
      category: "community",
      severity: "info",
      title: "No community reports on file",
      detail:
        "Nobody has reported this seller to us yet. That does not prove they are legitimate — most victims never report.",
      source: "community",
    });
  }

  // ---------- Confidence ----------
  let confidence = 16;
  if (profile?.fetched) confidence += 18;
  if (profile?.followers !== undefined) confidence += 7;
  if (website?.fetched) confidence += 16;
  if (domain?.ageDays !== undefined) confidence += 12;
  if (domain?.aRecords.length) confidence += 4;
  if (domain?.certIssuer) confidence += 3;
  if (reportsChecked) confidence += 4;
  if (input.phone) confidence += 3;
  confidence = Math.min(88, confidence);

  return {
    id: crypto.randomUUID(),
    input,
    signals,
    score: {
      risk: 0,
      points: 0,
      positives: 0,
      verdict: "unproven",
      confidence,
      strongest: [],
    },
    profile,
    website,
    domain,
    meta: {
      startedAt: context.startedAt,
      durationMs: context.durationMs,
      sourcesOk: context.sourcesOk,
      sourcesFailed: context.sourcesFailed,
      version: "0.1.0",
    },
  };
}
