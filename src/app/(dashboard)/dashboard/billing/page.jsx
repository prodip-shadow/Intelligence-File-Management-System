import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { getBillingUsage } from "@/modules/organization/organization.service";
import { BillingClient } from "./client";
import BillingLoading from "./loading";

export const metadata = {
  title: "Billing & Quota",
};

async function BillingContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect("/dashboard");
  }

  const billing = await getBillingUsage(current.user.organizationId);

  return <BillingClient billing={billing} />;
}

export default function BillingPage() {
  return (
    <Suspense fallback={<BillingLoading />}>
      <BillingContent />
    </Suspense>
  );
}
