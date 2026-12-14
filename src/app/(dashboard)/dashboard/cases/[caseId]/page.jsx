import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { getCaseDetailService } from "@/modules/cases/cases.service";
import { listTeamMembersService } from "@/modules/team/team.service";
import { CaseDetailClient } from "./client";
import CaseDetailLoading from "./loading";

export const metadata = {
  title: "Case Workspace",
};

async function CaseDetailContent({ params }) {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.CASES_VIEW);
  } catch {
    redirect("/dashboard");
  }

  const { caseId } = await params;
  const orgId = current.user.organizationId;

  let detail;
  try {
    detail = await getCaseDetailService(orgId, caseId);
  } catch {
    redirect("/dashboard/cases");
  }

  const staffMembers = await listTeamMembersService(orgId);
  const canManageCases = hasPermission(current.user, PERMISSIONS.CASES_MANAGE);
  const canVerifyDocs = hasPermission(current.user, PERMISSIONS.DOCUMENTS_VERIFY);
  const canManageBookings = hasPermission(
    current.user,
    PERMISSIONS.BOOKINGS_MANAGE
  );
  const canViewFinance = hasPermission(current.user, PERMISSIONS.FINANCE_VIEW);
  const canManageFinance = hasPermission(
    current.user,
    PERMISSIONS.FINANCE_MANAGE
  );

  return (
    <CaseDetailClient
      detail={detail}
      organization={current.user.organization}
      staffMembers={staffMembers}
      canManageCases={canManageCases}
      canVerifyDocs={canVerifyDocs}
      canManageBookings={canManageBookings}
      canViewFinance={canViewFinance}
      canManageFinance={canManageFinance}
    />
  );
}

export default function CaseDetailPage({ params }) {
  return (
    <Suspense fallback={<CaseDetailLoading />}>
      <CaseDetailContent params={params} />
    </Suspense>
  );
}
