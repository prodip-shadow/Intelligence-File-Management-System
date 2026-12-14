import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth-guard";
import { getDashboardOverview } from "@/modules/organization/organization.service";
import { DashboardOverviewClient } from "./client";
import DashboardLoading from "./loading";

export const metadata = {
  title: "Dashboard",
};

async function DashboardOverviewContent() {
  const current = await getCurrentSession();
  if (!current) {
    redirect("/login");
  }

  if (current.user.userType === "client") {
    redirect("/portal");
  }

  if (!current.user.organizationId) {
    redirect("/login");
  }

  const overview = await getDashboardOverview(current.user.organizationId);

  return <DashboardOverviewClient overview={overview} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
