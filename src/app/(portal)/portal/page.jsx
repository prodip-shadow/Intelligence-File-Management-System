import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth-guard";
import { getClientPortalData } from "@/modules/portal/portal.service";
import { ClientPortalClient } from "./client";

export const metadata = {
  title: "Client Portal",
};

export default async function ClientPortalPage() {
  const current = await getCurrentSession();
  if (!current) {
    redirect("/login");
  }

  if (current.user.userType !== "client") {
    redirect("/dashboard");
  }

  const data = await getClientPortalData(current.user);

  return <ClientPortalClient data={data} user={current.user} />;
}
