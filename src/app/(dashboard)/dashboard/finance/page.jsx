import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { getFinanceOverviewService } from "@/modules/finance/finance.service";
import { FinanceClient } from "./client";
import FinanceLoading from "./loading";

export const metadata = {
  title: "Finance & Bookings",
};

async function FinanceContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.FINANCE_VIEW);
  } catch {
    redirect("/dashboard");
  }

  const overview = await getFinanceOverviewService(current.user.organizationId);
  const canManageFinance = hasPermission(current.user, PERMISSIONS.FINANCE_MANAGE);
  const canManageBookings = hasPermission(
    current.user,
    PERMISSIONS.BOOKINGS_MANAGE
  );

  return (
    <FinanceClient
      overview={overview}
      organization={current.user.organization}
      canManageFinance={canManageFinance}
      canManageBookings={canManageBookings}
    />
  );
}

export default function FinancePage() {
  return (
    <Suspense fallback={<FinanceLoading />}>
      <FinanceContent />
    </Suspense>
  );
}
