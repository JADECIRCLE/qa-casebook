import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { sql, newId } from "./db";

const COOKIE = "qa_session";

/** True only for local PGlite runs — never when published (DATABASE_URL) or production. */
export function isLocalDevRuntime(): boolean {
  return process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL?.trim();
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string | null;
  avatar_url: string | null;
};

/** Per-process ephemeral key for local-only runs; never a fixed string in source. */
let ephemeralLocalSecret: Uint8Array | null = null;

function secretKey(): Uint8Array {
  const raw = process.env.AUTH_SECRET?.trim();
  if (raw) return new TextEncoder().encode(raw);

  if (!isLocalDevRuntime()) {
    throw new Error("AUTH_SECRET is required outside local development");
  }

  if (!ephemeralLocalSecret) {
    ephemeralLocalSecret = randomBytes(32);
  }
  return ephemeralLocalSecret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secretKey());
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      avatarUrl: typeof payload.avatarUrl === "string" ? payload.avatarUrl : null,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

function toSession(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
  };
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const rows = await sql<UserRow>(
    "select id, email, name, password_hash, avatar_url from users where lower(email) = lower($1) limit 1",
    [email],
  );
  return rows[0] ?? null;
}

export async function registerLocalUser(input: {
  email: string;
  name: string;
  password: string;
}): Promise<SessionUser> {
  const existing = await findUserByEmail(input.email);
  if (existing) throw new Error("EMAIL_TAKEN");
  const id = newId();
  const passwordHash = await hashPassword(input.password);
  await sql(
    "insert into users (id, email, name, password_hash) values ($1, $2, $3, $4)",
    [id, input.email.toLowerCase(), input.name, passwordHash],
  );
  return { id, email: input.email.toLowerCase(), name: input.name, avatarUrl: null };
}

export async function loginLocalUser(email: string, password: string): Promise<SessionUser> {
  const user = await findUserByEmail(email);
  if (!user?.password_hash) throw new Error("INVALID_CREDENTIALS");
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) throw new Error("INVALID_CREDENTIALS");
  return toSession(user);
}

/**
 * Local-only demo identity with no password — usable solely via /api/auth/dev-login.
 * Never creates a known password that POST /api/auth/login could accept.
 */
export async function ensureDevUser(label = "演示工程师"): Promise<SessionUser> {
  if (!isLocalDevRuntime()) {
    throw new Error("DEV_LOGIN_DISABLED");
  }
  const email = "demo@qa-casebook.local";
  const existing = await findUserByEmail(email);
  if (existing) {
    if (existing.password_hash) {
      await sql("update users set password_hash = null where id = $1", [existing.id]);
    }
    return toSession(existing);
  }
  const id = newId();
  await sql(
    "insert into users (id, email, name, password_hash) values ($1, $2, $3, null)",
    [id, email, label],
  );
  return { id, email, name: label, avatarUrl: null };
}
