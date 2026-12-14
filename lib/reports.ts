import type { ReportEntry } from "./types";
import { normalizeHandle } from "./store";

export interface SellerCluster {
  id: string;
  reportIds: string[];
  handles: string[];
  aliases: string[];
  domains: string[];
  phones: string[];
  paymentRefs: string[];
  paymentMethods: string[];
  reportCount: number;
  amounts: string[];
  firstSeen: string;
  lastSeen: string;
  status: "reported" | "under_review" | "cleared" | "mixed";
  severity: "low" | "medium" | "high";
}

export interface ClusterSearchResult {
  query: string;
  clusters: SellerCluster[];
  totalMatches: number;
}

function digits(value?: string): string {
  return (value || "").replace(/\D/g, "");
}

export function maskPhone(value: string): string {
  const clean = digits(value);
  if (clean.length < 7) return clean;
  if (clean.length === 10) return `${clean.slice(0, 3)} *** ${clean.slice(-4)}`;
  return `${clean.slice(0, 4)} *** ${clean.slice(-3)}`;
}

function compareIso(a: string, b: string): number {
  return a.localeCompare(b);
}

/**
 * Union reports that share any identity key. A phone number or invoice
 * reference is a stronger link than a handle because scammers rename pages but
 * reuse the payment details.
 */
export function clusterReports(reports: ReportEntry[]): SellerCluster[] {
  const parent = reports.map((_, index) => index);
  const find = (index: number): number => {
    let current = index;
    while (parent[current] !== current) {
      parent[current] = parent[parent[current]];
      current = parent[current];
    }
    return current;
  };
  const union = (a: number, b: number) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent[rootB] = rootA;
  };

  const keys = new Map<string, number>();
  reports.forEach((report, index) => {
    const reportKeys = new Set<string>();
    reportKeys.add(`h:${normalizeHandle(report.handle)}`);
    for (const alias of report.aliases || []) {
      const clean = normalizeHandle(alias);
      if (clean) reportKeys.add(`a:${clean}`);
    }
    if (report.domain) reportKeys.add(`d:${report.domain.replace(/^www\./, "").toLowerCase()}`);
    const phone = digits(report.phone);
    if (phone.length >= 9) reportKeys.add(`p:${phone}`);
    if (report.paymentRef) reportKeys.add(`r:${report.paymentRef.trim().toLowerCase()}`);

    for (const key of reportKeys) {
      const existing = keys.get(key);
      if (existing === undefined) keys.set(key, index);
      else union(existing, index);
    }
  });

  const groups = new Map<number, ReportEntry[]>();
  reports.forEach((report, index) => {
    const root = find(index);
    groups.set(root, [...(groups.get(root) || []), report]);
  });

  const clusters: SellerCluster[] = [];
  for (const group of groups.values()) {
    const handles = new Set<string>();
    const aliases = new Set<string>();
    const domains = new Set<string>();
    const phones = new Set<string>();
    const refs = new Set<string>();
    const methods = new Set<string>();
    const amounts = new Set<string>();
    const statuses = new Set<string>();
    let firstSeen = group[0].createdAt;
    let lastSeen = group[0].createdAt;

    for (const report of group) {
      const handle = normalizeHandle(report.handle);
      if (handle) handles.add(handle);
      for (const alias of report.aliases || []) {
        const clean = normalizeHandle(alias);
        if (clean) aliases.add(clean);
      }
      if (report.domain) domains.add(report.domain.replace(/^www\./, "").toLowerCase());
      const phone = digits(report.phone);
      if (phone) phones.add(phone);
      if (report.paymentRef) refs.add(report.paymentRef.trim());
      if (report.paymentMethod) methods.add(report.paymentMethod.trim());
      if (report.amount) amounts.add(report.amount.trim());
      statuses.add(report.status || "reported");
      if (compareIso(report.createdAt, firstSeen) < 0) firstSeen = report.createdAt;
      if (compareIso(report.createdAt, lastSeen) > 0) lastSeen = report.createdAt;
    }

    const status: SellerCluster["status"] = statuses.has("under_review")
      ? "under_review"
      : statuses.has("cleared") && statuses.size === 1
        ? "cleared"
        : statuses.size > 1
          ? "mixed"
          : "reported";

    const severity: SellerCluster["severity"] =
      group.length >= 3 ? "high" : group.length === 2 ? "medium" : "low";

    clusters.push({
      id: [...handles][0] || [...phones][0] || crypto.randomUUID(),
      reportIds: group.map((report) => report.id),
      handles: [...handles],
      aliases: [...aliases],
      domains: [...domains],
      phones: [...phones],
      paymentRefs: [...refs],
      paymentMethods: [...methods],
      reportCount: group.length,
      amounts: [...amounts],
      firstSeen,
      lastSeen,
      status,
      severity,
    });
  }

  return clusters.sort((a, b) => {
    if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
    return compareIso(b.lastSeen, a.lastSeen);
  });
}

export function searchClusters(reports: ReportEntry[], rawQuery: string): ClusterSearchResult {
  const query = rawQuery.trim();
  if (!query) return { query, clusters: [], totalMatches: 0 };

  const digitsQuery = digits(query);
  const isPhoneQuery = digitsQuery.length >= 7 && /^[\d\s()+-]+$/.test(query);
  const handleQuery = normalizeHandle(query);
  const textQuery = query.replace(/^www\./, "").toLowerCase();

  const matches = reports.filter((report) => {
    if (isPhoneQuery) {
      const phone = digits(report.phone);
      if (phone && phone.includes(digitsQuery)) return true;
    }
    if (handleQuery) {
      if (normalizeHandle(report.handle).includes(handleQuery)) return true;
      if ((report.aliases || []).some((alias) => normalizeHandle(alias).includes(handleQuery))) return true;
    }
    if (textQuery && report.domain?.toLowerCase().includes(textQuery)) return true;
    if (textQuery && report.paymentRef?.toLowerCase().includes(textQuery)) return true;
    return false;
  });

  const matchedIds = new Set(matches.map((report) => report.id));
  const clusters = clusterReports(reports)
    .filter((cluster) => cluster.reportIds.some((id) => matchedIds.has(id)))
    .filter((cluster) => cluster.handles.length > 0 || cluster.phones.length > 0 || cluster.paymentRefs.length > 0)
    .slice(0, 25);

  return {
    query,
    clusters,
    totalMatches: matchedIds.size,
  };
}

export function publicCluster(cluster: SellerCluster): Omit<SellerCluster, "phones" | "reportIds"> & {
  phonesMasked: string[];
} {
  const { phones, reportIds: _reportIds, ...rest } = cluster;
  return { ...rest, phonesMasked: phones.map(maskPhone) };
}
