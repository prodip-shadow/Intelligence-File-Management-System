import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { findActiveSessionWithUser } from "@/modules/auth/auth.repository";
import { AUTH_CONFIG } from "./config";
import { hashToken } from "./crypto";
import { ForbiddenError, UnauthorizedError } from "./errors";
import { hasPermission } from "./permissions";

function toSafeOrganization(organization) {
  if (!organization) return null;
  return {
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    sector: organization.sector,
    currency: organization.currency,
    logoUrl: organization.logoUrl,
    brandColor: organization.brandColor,
    plan: organization.plan,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}

function toSafeRole(role) {
  if (!role) return null;
  return {
    id: role.id,
    organizationId: role.organizationId,
    name: role.name,
    permissions: Array.isArray(role.permissions) ? role.permissions : [],
    isOwner: Boolean(role.isOwner),
  };
}

export function toSafeUser(user, organization = null, role = null) {
  if (!user) return null;
  return {
    id: user.id,
    organizationId: user.organizationId ?? null,
    roleId: user.roleId ?? null,
    userType: user.userType || "staff",
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    avatarUrl: user.avatarUrl,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    organization: toSafeOrganization(organization),
    role: toSafeRole(role),
  };
}

export async function setSessionCookie(rawToken, expiresAt) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_CONFIG.sessionCookieName, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_CONFIG.sessionCookieName);
}

export const getCurrentSession = cache(async function getCurrentSession() {
  await connection();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(AUTH_CONFIG.sessionCookieName)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = await findActiveSessionWithUser(tokenHash, new Date());

  if (!row || row.user.status !== "active") {
    return null;
  }

  const safeUser = toSafeUser(row.user, row.organization, row.role);

  return {
    session: row.session,
    user: safeUser,
    organization: safeUser.organization,
    role: safeUser.role,
    settings: row.settings || {
      theme: "system",
      language: "en",
      emailNotifications: true,
    },
    isPasswordConfirmed: isSessionPasswordConfirmed(row.session),
  };
});

export async function getCurrentUser() {
  const current = await getCurrentSession();
  return current ? current.user : null;
}

export async function requireAuth() {
  const current = await getCurrentSession();
  if (!current) {
    throw new UnauthorizedError("Authentication required.");
  }

  if (AUTH_CONFIG.requireEmailVerification && !current.user.emailVerifiedAt) {
    throw new ForbiddenError("Please verify your email address to continue.");
  }

  return current;
}

export async function requireStaff() {
  const current = await requireAuth();
  if (current.user.userType !== "staff" || !current.user.organizationId) {
    throw new ForbiddenError("Staff workspace access required.");
  }
  return current;
}

export async function requireClient() {
  const current = await requireAuth();
  if (current.user.userType !== "client" || !current.user.organizationId) {
    throw new ForbiddenError("Client portal access required.");
  }
  return current;
}

export async function requirePermission(permission) {
  const current = await requireStaff();
  if (!hasPermission(current.user, permission)) {
    throw new ForbiddenError("You do not have permission to perform this action.");
  }
  return current;
}

export function isSessionPasswordConfirmed(session) {
  if (!session?.lastConfirmedAt) return false;
  return (
    Date.now() - session.lastConfirmedAt.getTime() <=
    AUTH_CONFIG.passwordConfirmationDurationMs
  );
}

export async function requireConfirmedPassword() {
  const current = await requireAuth();
  const confirmedAt = current.session.lastConfirmedAt;

  if (!confirmedAt) {
    throw new ForbiddenError("Password confirmation required.");
  }

  const elapsed = Date.now() - confirmedAt.getTime();
  if (elapsed > AUTH_CONFIG.passwordConfirmationDurationMs) {
    throw new ForbiddenError("Password confirmation expired. Please confirm again.");
  }

  return current;
}
