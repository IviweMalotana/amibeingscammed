import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export type UserRole = "admin" | "member";
export type UserPlan = "free" | "test" | "pro";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  plan: UserPlan;
  /** Test accounts never enter a billing flow, even after billing ships. */
  billingExempt: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  plan: UserPlan;
  billingExempt: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

const USERS_FILE = process.env.USERS_FILE || path.join(process.cwd(), "data", "users.json");
const COOKIE_NAME = "aibs_session";
const SESSION_DAYS = 30;

const globalStore = globalThis as typeof globalThis & {
  __aibsUsers?: User[];
  __aibsSeed?: Promise<void>;
};
globalStore.__aibsUsers ??= undefined;

export function billingExemptEmails(): string[] {
  return (process.env.TEST_ACCOUNT_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isBillingExempt(email: string): boolean {
  return billingExemptEmails().includes(email.trim().toLowerCase());
}

export function publicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

function authSecret(): string {
  return process.env.AUTH_SECRET || "dev-only-insecure-secret-change-me";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, expected] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const derived = scryptSync(password, salt, 64);
  const target = Buffer.from(expected, "hex");
  if (derived.length !== target.length) return false;
  return timingSafeEqual(derived, target);
}

async function readUsers(): Promise<User[]> {
  if (globalStore.__aibsUsers) return globalStore.__aibsUsers;
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as User[];
    globalStore.__aibsUsers = Array.isArray(parsed) ? parsed : [];
  } catch {
    globalStore.__aibsUsers = [];
  }
  return globalStore.__aibsUsers;
}

async function writeUsers(users: User[]): Promise<void> {
  globalStore.__aibsUsers = users;
  try {
    await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch {
    // Read-only hosts (Vercel) keep the seed in memory for this instance.
  }
}

/**
 * Seed the shared play account. The email comes from TEST_ACCOUNT_EMAILS, the
 * password from TEST_ACCOUNT_PASSWORD. It is marked billingExempt so adding
 * Paystack later cannot charge it.
 */
export async function ensureSeedUser(): Promise<void> {
  if (globalStore.__aibsSeed) return globalStore.__aibsSeed;
  globalStore.__aibsSeed = (async () => {
    const emails = billingExemptEmails();
    const password = process.env.TEST_ACCOUNT_PASSWORD;
    if (emails.length === 0 || !password) return;

    const users = await readUsers();
    let changed = false;
    for (const email of emails) {
      if (users.some((user) => user.email === email)) continue;
      users.push({
        id: crypto.randomUUID(),
        email,
        name: "Play account",
        passwordHash: hashPassword(password),
        role: "admin",
        plan: "test",
        billingExempt: true,
        createdAt: new Date().toISOString(),
      });
      changed = true;
    }
    if (changed) await writeUsers(users);
  })();
  return globalStore.__aibsSeed;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  await ensureSeedUser();
  const users = await readUsers();
  const normalized = email.trim().toLowerCase();
  return users.find((user) => user.email === normalized) ?? null;
}

export async function findUserById(id: string): Promise<User | null> {
  const users = await readUsers();
  return users.find((user) => user.id === id) ?? null;
}

export async function authenticate(email: string, password: string): Promise<User | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  user.lastLoginAt = new Date().toISOString();
  const users = await readUsers();
  await writeUsers(users);
  return user;
}

export async function upsertSsoUser(input: {
  email: string;
  name?: string;
  role?: UserRole;
}): Promise<User> {
  await ensureSeedUser();
  const email = input.email.trim().toLowerCase();
  const users = await readUsers();
  let user = users.find((entry) => entry.email === email);
  if (!user) {
    user = {
      id: crypto.randomUUID(),
      email,
      name: input.name || email.split("@")[0],
      // SSO users have no local password. Use a locked hash that cannot match.
      passwordHash: hashPassword(randomBytes(32).toString("hex")),
      role: input.role || "admin",
      plan: isBillingExempt(email) ? "test" : "free",
      billingExempt: isBillingExempt(email),
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
    users.push(user);
    await writeUsers(users);
  } else {
    user.lastLoginAt = new Date().toISOString();
    await writeUsers(users);
  }
  return user;
}

function signSession(payload: string): string {
  return createHmac("sha256", authSecret()).update(payload).digest("base64url");
}

export function createSessionToken(user: User): string {
  const body = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      exp: Math.floor(Date.now() / 1000) + SESSION_DAYS * 24 * 60 * 60,
    }),
  ).toString("base64url");
  return `${body}.${signSession(body)}`;
}

export function readSessionToken(token: string | undefined | null): { sub: string; email: string } | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = signSession(body);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: parsed.sub, email: parsed.email || "" };
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = COOKIE_NAME;
export const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

export function sessionCookieOptions() {
  return {
    name: COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export async function getSessionUserFromToken(token: string | undefined | null): Promise<PublicUser | null> {
  const session = readSessionToken(token);
  if (!session) return null;
  const user = await findUserById(session.sub);
  if (!user) return null;
  return publicUser(user);
}
