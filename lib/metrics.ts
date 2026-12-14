import { promises as fs } from "node:fs";
import path from "node:path";

export interface Counters {
  scans: number;
  conversations: number;
  bulkHandles: number;
  reports: number;
  aiCalls: number;
  browserRuns: number;
  updatedAt: string;
}

const FILE = process.env.METRICS_FILE || path.join(process.cwd(), "data", "metrics.json");
const globalStore = globalThis as typeof globalThis & { __aibsMetrics?: Counters };

const EMPTY: Counters = {
  scans: 0,
  conversations: 0,
  bulkHandles: 0,
  reports: 0,
  aiCalls: 0,
  browserRuns: 0,
  updatedAt: new Date(0).toISOString(),
};

async function read(): Promise<Counters> {
  if (globalStore.__aibsMetrics) return globalStore.__aibsMetrics;
  try {
    const raw = await fs.readFile(FILE, "utf8");
    globalStore.__aibsMetrics = { ...EMPTY, ...(JSON.parse(raw) as Partial<Counters>) };
  } catch {
    globalStore.__aibsMetrics = { ...EMPTY };
  }
  return globalStore.__aibsMetrics;
}

export async function recordMetric(key: keyof Omit<Counters, "updatedAt">, amount = 1): Promise<void> {
  const counters = await read();
  counters[key] += amount;
  counters.updatedAt = new Date().toISOString();
  try {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(counters, null, 2), "utf8");
  } catch {
    // Counter persistence is best-effort.
  }
}

export async function getCounters(): Promise<Counters> {
  return { ...(await read()) };
}
