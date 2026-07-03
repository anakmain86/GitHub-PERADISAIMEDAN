import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db, adminUsersTable, type AdminRole, ADMIN_ROLES } from "@workspace/db";
import { logger } from "./logger";

const ADMIN_COOKIE_NAME = "admin_session";
const BCRYPT_ROUNDS = 10;

interface AdminSessionPayload {
  userId: number;
  username: string;
  role: AdminRole;
}

declare global {
  namespace Express {
    interface Request {
      adminSession?: AdminSessionPayload;
    }
  }
}

export function isValidRole(role: string): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Ensures at least one full_access admin exists. If the admin_users table is
 * empty and ADMIN_USERNAME/ADMIN_PASSWORD env vars are set, seeds the first
 * full_access account from them so the system remains accessible after
 * migrating away from the old env-var-only login.
 */
export async function ensureSeedAdmin(): Promise<void> {
  const existing = await db.select({ id: adminUsersTable.id }).from(adminUsersTable).limit(1);
  if (existing.length > 0) return;

  const seedUsername = process.env.ADMIN_USERNAME;
  const seedPassword = process.env.ADMIN_PASSWORD;
  if (!seedUsername || !seedPassword) {
    logger.warn(
      "No admin_users exist and ADMIN_USERNAME/ADMIN_PASSWORD are not set. No admin can log in until a user is seeded.",
    );
    return;
  }

  const passwordHash = await hashPassword(seedPassword);
  await db.insert(adminUsersTable).values({
    username: seedUsername,
    passwordHash,
    role: "full_access",
  });
  logger.info({ username: seedUsername }, "Seeded initial full_access admin user");
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
): Promise<AdminSessionPayload | null> {
  const [user] = await db
    .select()
    .from(adminUsersTable)
    .where(eq(adminUsersTable.username, username))
    .limit(1);

  if (!user) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  if (!isValidRole(user.role)) return null;

  return { userId: user.id, username: user.username, role: user.role };
}

export function setAdminSessionCookie(res: Response, session: AdminSessionPayload): void {
  res.cookie(ADMIN_COOKIE_NAME, JSON.stringify(session), {
    httpOnly: true,
    signed: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 12,
  });
}

export function clearAdminSessionCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME);
}

export function getAdminSession(req: Request): AdminSessionPayload | null {
  const raw = req.signedCookies?.[ADMIN_COOKIE_NAME];
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as AdminSessionPayload;
    if (!parsed.userId || !parsed.username || !isValidRole(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(req: Request): boolean {
  return getAdminSession(req) !== null;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getAdminSession(req);
  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.adminSession = session;
  next();
}

/**
 * Restricts access to admins whose role is in `allowedRoles`. Must run after
 * `requireAdmin`. full_access is not implicitly allowed everywhere -- pass it
 * explicitly in `allowedRoles` where it should be able to act.
 */
export function requireRole(...allowedRoles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const session = req.adminSession ?? getAdminSession(req);
    if (!session) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!allowedRoles.includes(session.role)) {
      res.status(403).json({ error: "Anda tidak memiliki akses untuk aksi ini" });
      return;
    }
    req.adminSession = session;
    next();
  };
}
