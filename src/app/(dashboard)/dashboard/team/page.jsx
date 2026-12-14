import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { listRolesService } from "@/modules/roles/roles.service";
import { listTeamMembersService } from "@/modules/team/team.service";
import { TeamClient } from "./client";
import TeamLoading from "./loading";

export const metadata = {
  title: "Team & Roles",
};

async function TeamContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.TEAM_MANAGE);
  } catch {
    redirect("/dashboard");
  }

  const [staff, roles] = await Promise.all([
    listTeamMembersService(current.user.organizationId),
    listRolesService(current.user.organizationId),
  ]);

  return (
    <TeamClient
      initialStaff={staff}
      initialRoles={roles}
      currentUserId={current.user.id}
    />
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<TeamLoading />}>
      <TeamContent />
    </Suspense>
  );
}
