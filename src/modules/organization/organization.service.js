import { NotFoundError, ValidationError } from "@/lib/errors";
import { createAuditLog } from "@/modules/audit/audit.repository";
import * as repository from "./organization.repository";
import {
  requestPlanUpgradeSchema,
  updateOrganizationBrandingSchema,
} from "./organization.validation";

export const PLAN_LIMITS = {
  starter: {
    key: "starter",
    label: "Starter",
    priceLabel: "Free / Trial",
    staff: 3,
    cases: 25,
    files: 100,
  },
  pro: {
    key: "pro",
    label: "Pro",
    priceLabel: "BDT 4,500 / mo",
    staff: 15,
    cases: 200,
    files: 1000,
  },
  enterprise: {
    key: "enterprise",
    label: "Enterprise",
    priceLabel: "Custom",
    staff: null,
    cases: null,
    files: null,
  },
};

export async function getDashboardOverview(organizationId) {
  const [organization, dashboardData] = await Promise.all([
    repository.findOrganizationById(organizationId),
    repository.getDashboardCountsAndData(organizationId),
  ]);

  if (!organization) {
    throw new NotFoundError("Organization not found.");
  }

  return {
    organization,
    ...dashboardData,
  };
}

export async function updateOrganizationBranding(
  { organizationId, actorName },
  input
) {
  const data = updateOrganizationBrandingSchema.parse(input);
  const existing = await repository.findOrganizationById(organizationId);
  if (!existing) {
    throw new NotFoundError("Organization not found.");
  }

  const slugConflict = await repository.findOrganizationBySlugExcludingId(
    data.slug,
    organizationId
  );
  if (slugConflict) {
    throw new ValidationError("This portal slug is already in use.");
  }

  const updated = await repository.updateOrganization(organizationId, {
    name: data.name,
    slug: data.slug,
    currency: data.currency,
    logoUrl: data.logoUrl || null,
    brandColor: data.brandColor,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "organization.branding_updated",
    details: `Updated agency branding (slug: ${data.slug}, currency: ${data.currency})`,
  });

  return updated;
}

export async function getBillingUsage(organizationId) {
  const [organization, usage] = await Promise.all([
    repository.findOrganizationById(organizationId),
    repository.getUsageCounts(organizationId),
  ]);

  if (!organization) {
    throw new NotFoundError("Organization not found.");
  }

  const planKey = organization.plan || "starter";
  const limits = PLAN_LIMITS[planKey] || PLAN_LIMITS.starter;

  return {
    organization,
    plan: planKey,
    limits,
    usage,
    allPlans: PLAN_LIMITS,
  };
}

export async function requestPlanUpgrade(
  { organizationId, actorName },
  input
) {
  const data = requestPlanUpgradeSchema.parse(input);
  const existing = await repository.findOrganizationById(organizationId);
  if (!existing) {
    throw new NotFoundError("Organization not found.");
  }

  const updated = await repository.updateOrganization(organizationId, {
    plan: data.plan,
  });

  await createAuditLog({
    organizationId,
    actorName,
    action: "organization.plan_updated",
    details: `Changed subscription plan from ${existing.plan} to ${data.plan}`,
  });

  return updated;
}
