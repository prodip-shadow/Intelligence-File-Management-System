import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { findOrganizationById } from "@/modules/organization/organization.repository";
import { AgencyBrandingClient } from "./client";
import AgencyBrandingLoading from "./loading";

export const metadata = {
  title: "Agency Branding",
};

async function AgencyBrandingContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect("/dashboard");
  }

  const organization = await findOrganizationById(current.user.organizationId);
  if (!organization) {
    redirect("/dashboard");
  }

  return <AgencyBrandingClient organization={organization} />;
}

export default function AgencyBrandingPage() {
  return (
    <Suspense fallback={<AgencyBrandingLoading />}>
      <AgencyBrandingContent />
    </Suspense>
  );
}
