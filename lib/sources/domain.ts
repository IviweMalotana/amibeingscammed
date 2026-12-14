import { resolve4, resolveMx, resolveNs, resolveTxt } from "node:dns/promises";
import tls from "node:tls";
import { safeFetch, isPublicDomainName } from "../http";
import type { DomainSummary } from "../types";

function daysBetween(from: Date, to = new Date()): number {
  return Math.max(0, Math.round((to.getTime() - from.getTime()) / 86_400_000));
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface RdapResponse {
  events?: Array<{ eventAction?: string; eventDate?: string }>;
  entities?: Array<{
    roles?: string[];
    vcardArray?: unknown[];
  }>;
}

function rdapRegistrar(data: RdapResponse): string | undefined {
  for (const entity of data.entities ?? []) {
    if (!entity.roles?.includes("registrar")) continue;
    const vcard = entity.vcardArray?.[1];
    if (Array.isArray(vcard)) {
      for (const field of vcard) {
        if (Array.isArray(field) && field[0] === "fn" && typeof field[3] === "string") {
          return field[3];
        }
      }
    }
  }
  return undefined;
}

async function viaRdap(domain: string): Promise<Partial<DomainSummary> | null> {
  const response = await safeFetch(`https://rdap.org/domain/${domain}`, {
    timeoutMs: 10_000,
    maxBytes: 600_000,
    accept: "application/rdap+json, application/json",
  });
  if (!response.ok || !response.html) return null;
  try {
    const data = JSON.parse(response.html) as RdapResponse;
    const registration = data.events?.find((event) =>
      ["registration", "registered"].includes(event.eventAction ?? ""),
    )?.eventDate;
    const expiration = data.events?.find((event) => event.eventAction === "expiration")?.eventDate;
    if (!registration) return null;
    const created = new Date(registration);
    return {
      createdAt: created.toISOString(),
      ageDays: daysBetween(created),
      registrar: rdapRegistrar(data),
      expires: expiration ? new Date(expiration).toISOString() : undefined,
      registrationSource: "rdap",
    };
  } catch {
    return null;
  }
}

async function viaCrtSh(domain: string): Promise<Partial<DomainSummary> | null> {
  const response = await safeFetch(
    `https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`,
    { timeoutMs: 11_000, maxBytes: 2_500_000, accept: "application/json" },
  );
  if (!response.ok || !response.html) return null;
  try {
    const rows = JSON.parse(response.html) as Array<{ not_before?: string; name_value?: string }>;
    const dates = rows
      .map((row) => row.not_before)
      .filter((value): value is string => Boolean(value))
      .map((value) => new Date(value))
      .filter((date) => !Number.isNaN(date.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());
    if (!dates.length) return null;
    const earliest = dates[0];
    return {
      createdAt: earliest.toISOString(),
      ageDays: daysBetween(earliest),
      registrationSource: "crt.sh",
    };
  } catch {
    return null;
  }
}

async function getDns(domain: string) {
  const [a, mx, ns, txt] = await Promise.all([
    withTimeout(resolve4(domain).catch(() => [] as string[]), 5000),
    withTimeout(resolveMx(domain).catch(() => []), 5000),
    withTimeout(resolveNs(domain).catch(() => [] as string[]), 5000),
    withTimeout(resolveTxt(domain).catch(() => [] as string[][]), 5000),
  ]);

  const txtRecords = (txt ?? []).map((chunks) => chunks.join(""));
  return {
    aRecords: a ?? [],
    mxRecords: (mx ?? []).map((record) => record.exchange).filter(Boolean),
    nameservers: ns ?? [],
    hasSpf: txtRecords.some((record) => record.toLowerCase().startsWith("v=spf1")),
    txtRecords,
  };
}

async function getDmarc(domain: string): Promise<boolean> {
  const records = await withTimeout(
    resolveTxt(`_dmarc.${domain}`).catch(() => [] as string[][]),
    4000,
  );
  return (records ?? []).some((chunks) => chunks.join("").toLowerCase().includes("v=dmarc1"));
}

async function getCertificate(domain: string): Promise<Partial<DomainSummary>> {
  return new Promise<Partial<DomainSummary>>((resolve) => {
    let settled = false;
    const finish = (value: Partial<DomainSummary>) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(value);
    };

    const socket = tls.connect(
      { host: domain, port: 443, servername: domain, timeout: 6500, rejectUnauthorized: false },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          if (!cert || !cert.valid_from) return finish({});
          const issuer =
            (cert.issuer && (cert.issuer.O || cert.issuer.CN)) || cert.issuer?.CN || undefined;
          finish({
            certIssuer: typeof issuer === "string" ? issuer : undefined,
            certValidFrom: new Date(cert.valid_from).toISOString(),
            certValidTo: cert.valid_to ? new Date(cert.valid_to).toISOString() : undefined,
          });
        } catch {
          finish({});
        }
      },
    );

    socket.on("error", () => finish({}));
    socket.on("timeout", () => finish({}));
    socket.setTimeout(6500);
  });
}

export async function collectDomain(domain: string): Promise<DomainSummary> {
  const notes: string[] = [];
  const base: DomainSummary = {
    domain,
    nameservers: [],
    aRecords: [],
    mxRecords: [],
    hasSpf: false,
    hasDmarc: false,
    fetched: false,
    notes,
  };

  if (!isPublicDomainName(domain)) {
    notes.push("This address is not a public domain that can be inspected.");
    return base;
  }

  const [dns, dmarc, cert] = await Promise.all([
    getDns(domain),
    getDmarc(domain),
    getCertificate(domain).catch((): Partial<DomainSummary> => ({})),
  ]);

  let registry = await viaRdap(domain).catch(() => null);
  if (!registry) {
    registry = await viaCrtSh(domain).catch(() => null);
    if (registry?.registrationSource === "crt.sh") {
      notes.push(
        "No registry (RDAP) record was available for this domain. The age below is the first certificate seen, which can be newer than the actual registration.",
      );
    }
  }

  if (!registry) notes.push("Could not determine domain age from public registry data.");

  return {
    ...base,
    ...registry,
    nameservers: dns.nameservers,
    aRecords: dns.aRecords,
    mxRecords: dns.mxRecords,
    hasSpf: dns.hasSpf,
    hasDmarc: dmarc,
    certIssuer: cert.certIssuer,
    certValidFrom: cert.certValidFrom,
    certValidTo: cert.certValidTo,
    fetched: Boolean(
      registry || dns.aRecords.length || cert.certIssuer || dns.nameservers.length,
    ),
    notes,
  };
}
