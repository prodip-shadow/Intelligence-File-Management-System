import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { listCasesService } from "@/modules/cases/cases.service";
import { listClientsService } from "@/modules/clients/clients.service";
import { listTeamMembersService } from "@/modules/team/team.service";
import { CasesClient } from "./client";
import CasesLoading from "./loading";

export const metadata = {
  title: "Visa Cases",
};

async function CasesContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.CASES_VIEW);
  } catch {
    redirect("/dashboard");
  }

  const orgId = current.user.organizationId;
  const [casesList, clients, staffMembers] = await Promise.all([
    listCasesService(orgId),
    listClientsService(orgId),
    listTeamMembersService(orgId),
  ]);

  const canManage = hasPermission(current.user, PERMISSIONS.CASES_MANAGE);

  return (
    <CasesClient
      initialCases={casesList}
      clients={clients}
      staffMembers={staffMembers}
      canManage={canManage}
    />
  );
}

export default function CasesPage() {
  return (
    <Suspense fallback={<CasesLoading />}>
      <CasesContent />
    </Suspense>
  );
}
