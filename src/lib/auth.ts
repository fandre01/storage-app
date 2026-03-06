import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { Account, AccountRole, Session, StorageStore } from "@/lib/types";

export const SESSION_COOKIE_NAME = "storage_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function nowIso() {
  return new Date().toISOString();
}

function expiresAtIso() {
  return new Date(Date.now() + SESSION_TTL_MS).toISOString();
}

function parseCookies(request: Request): Map<string, string> {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const parsed = new Map<string, string>();

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValueParts] = part.trim().split("=");
    if (!rawName || rawValueParts.length === 0) {
      continue;
    }

    parsed.set(rawName, decodeURIComponent(rawValueParts.join("=")));
  }

  return parsed;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${digest}`;
}

function verifyPassword(password: string, passwordHash: string): boolean {
  const [salt, digest] = passwordHash.split(":");
  if (!salt || !digest) {
    return false;
  }

  const expected = Buffer.from(digest, "hex");
  const actual = scryptSync(password, salt, 64);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export function sanitizeAccount(account: Account) {
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: account.role,
    isOwner: hasGlobalAccess(account),
    createdAt: account.createdAt,
  };
}

export function hasGlobalAccess(account: Account): boolean {
  const configuredOwnerEmail = process.env.COMPANY_OWNER_EMAIL?.trim().toLowerCase();

  if (configuredOwnerEmail) {
    return account.email.toLowerCase() === configuredOwnerEmail;
  }

  return account.role === "manager";
}

export function issueSessionCookie(sessionId: string): string {
  const maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000);
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function cleanupExpiredSessions(store: StorageStore): void {
  const now = Date.now();
  store.sessions = store.sessions.filter((session) => new Date(session.expiresAt).getTime() > now);
}

export function createAccount(input: {
  store: StorageStore;
  fullName: string;
  email: string;
  password: string;
}): Account {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = input.store.accounts.find((account) => account.email.toLowerCase() === normalizedEmail);

  if (existing) {
    throw new Error("An account already exists with this email.");
  }

  const configuredOwnerEmail = process.env.COMPANY_OWNER_EMAIL?.trim().toLowerCase();
  const existingManager = input.store.accounts.find((account) => account.role === "manager");
  const isConfiguredOwner = Boolean(configuredOwnerEmail) && configuredOwnerEmail === normalizedEmail;

  let role: AccountRole;

  if (configuredOwnerEmail) {
    if (isConfiguredOwner) {
      if (existingManager && existingManager.email.toLowerCase() !== normalizedEmail) {
        throw new Error("A different manager account already exists. Update COMPANY_OWNER_EMAIL or reset data.");
      }

      role = "manager";
    } else {
      role = "user";
    }
  } else {
    const firstAccount = input.store.accounts.length === 0;
    role = firstAccount ? "manager" : "user";
  }

  const account: Account = {
    id: randomUUID(),
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    role,
    createdAt: nowIso(),
  };

  input.store.accounts.unshift(account);
  return account;
}

export function createSession(input: { store: StorageStore; accountId: string }): Session {
  cleanupExpiredSessions(input.store);

  const session: Session = {
    id: randomBytes(24).toString("hex"),
    accountId: input.accountId,
    createdAt: nowIso(),
    expiresAt: expiresAtIso(),
  };

  input.store.sessions.unshift(session);
  return session;
}

export function findAccountByCredentials(input: {
  store: StorageStore;
  email: string;
  password: string;
}): Account | null {
  const normalizedEmail = input.email.trim().toLowerCase();
  const account = input.store.accounts.find((item) => item.email.toLowerCase() === normalizedEmail);

  if (!account) {
    return null;
  }

  return verifyPassword(input.password, account.passwordHash) ? account : null;
}

export function getAuthenticatedAccount(request: Request, store: StorageStore): Account | null {
  cleanupExpiredSessions(store);

  const cookies = parseCookies(request);
  const sessionId = cookies.get(SESSION_COOKIE_NAME);

  if (!sessionId) {
    return null;
  }

  return getAccountBySessionId(store, sessionId);
}

export function getAccountBySessionId(store: StorageStore, sessionId?: string): Account | null {
  if (!sessionId) {
    return null;
  }

  const session = store.sessions.find((item) => item.id === sessionId);
  if (!session) {
    return null;
  }

  return store.accounts.find((item) => item.id === session.accountId) ?? null;
}

export function deleteSession(request: Request, store: StorageStore): void {
  const cookies = parseCookies(request);
  const sessionId = cookies.get(SESSION_COOKIE_NAME);

  if (!sessionId) {
    return;
  }

  store.sessions = store.sessions.filter((session) => session.id !== sessionId);
}

export function canAccessOwner(account: Account, ownerAccountId: string): boolean {
  return hasGlobalAccess(account) || account.id === ownerAccountId;
}
