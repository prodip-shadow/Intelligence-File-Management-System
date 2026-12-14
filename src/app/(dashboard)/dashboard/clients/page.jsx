import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth-guard";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { listClientsService } from "@/modules/clients/clients.service";
import { ClientsClient } from "./client";
import ClientsLoading from "./loading";

export const metadata = {
  title: "Clients",
};

async function ClientsContent() {
  let current;
  try {
    current = await requirePermission(PERMISSIONS.CLIENTS_VIEW);
  } catch {
    redirect("/dashboard");
  }

  const clients = await listClientsService(current.user.organizationId);
  const canManage = hasPermission(current.user, PERMISSIONS.CLIENTS_MANAGE);

  return <ClientsClient initialClients={clients} canManage={canManage} />;
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<ClientsLoading />}>
      <ClientsContent />
    </Suspense>
  );
}
