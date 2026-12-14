import { normalizePhone } from "../parse";

export interface PhoneCheck {
  raw: string;
  normalized?: string;
  valid: boolean;
  mobile: boolean;
  countryCode?: string;
  country?: string;
  note: string;
}

const FOREIGN_CODES: Record<string, string> = {
  "1": "USA / Canada",
  "44": "United Kingdom",
  "234": "Nigeria",
  "86": "China",
  "92": "Pakistan",
  "91": "India",
  "971": "UAE",
  "254": "Kenya",
  "263": "Zimbabwe",
  "260": "Zambia",
  "258": "Mozambique",
  "27": "South Africa",
};

export function checkPhone(raw: string): PhoneCheck {
  const normalized = normalizePhone(raw);
  if (!normalized) {
    return { raw, valid: false, mobile: false, note: "No usable phone number supplied." };
  }

  const digits = normalized.replace(/\D/g, "");
  const foreignMatch = digits.match(/^(1|44|234|86|92|91|971|254|263|260|258)(\d{6,})$/);
  const isSa = /^0\d{9}$/.test(digits);
  // SA mobile ranges: 060–069, 071–076, 078–079, 081–084. 087 is VoIP.
  const mobile = isSa && /^0(6\d|7[1-9]|8[1-4])\d{7}$/.test(digits);
  const landline = isSa && !mobile;

  if (isSa) {
    return {
      raw,
      normalized: digits,
      valid: true,
      mobile,
      countryCode: "+27",
      country: "South Africa",
      note: mobile
        ? "Valid South African mobile number format."
        : landline
          ? "Valid South African landline format."
          : "Looks like a South African number but the prefix is unusual.",
    };
  }

  if (foreignMatch) {
    const code = foreignMatch[1];
    return {
      raw,
      normalized: digits,
      valid: true,
      mobile: false,
      countryCode: `+${code}`,
      country: FOREIGN_CODES[code] ?? "Outside South Africa",
      note: `This is a ${FOREIGN_CODES[code] ?? "foreign"} number, not a South African one.`,
    };
  }

  return {
    raw,
    normalized: digits,
    valid: false,
    mobile: false,
    note: "This does not look like a valid South African phone number.",
  };
}
