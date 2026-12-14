"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Pencil, Plus, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  createClientAction,
  updateClientAction,
} from "@/modules/clients/clients.actions";

function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function formatDisplayDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  passportNumber: "",
  passportExpiry: "",
};

export function ClientsClient({ initialClients, canManage }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [duplicates, setDuplicates] = useState([]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialClients;
    return initialClients.filter(
      (c) =>
        c.fullName?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.normalizedPhone?.toLowerCase().includes(q) ||
        c.passportNumber?.toLowerCase().includes(q)
    );
  }, [initialClients, search]);

  function openCreateDialog() {
    setEditingClient(null);
    setForm(EMPTY_FORM);
    setDuplicates([]);
    setDialogOpen(true);
  }

  function openEditDialog(client) {
    setEditingClient(client);
    setForm({
      fullName: client.fullName || "",
      phone: client.phone || "",
      passportNumber: client.passportNumber || "",
      passportExpiry: formatDateInput(client.passportExpiry),
    });
    setDuplicates([]);
    setDialogOpen(true);
  }

  function submitClient(confirmDuplicate = false) {
    startTransition(async () => {
      const payload = editingClient
        ? { ...form, clientId: editingClient.id, confirmDuplicate }
        : { ...form, confirmDuplicate };

      const res = editingClient
        ? await updateClientAction(payload)
        : await createClientAction(payload);

      if (!res.success) {
        toast.error(res.message || "Unable to save client.");
        return;
      }

      if (res.data?.duplicateWarning) {
        setDuplicates(res.data.duplicates || []);
        return;
      }

      toast.success(editingClient ? "Client updated." : "Client added.");
      setDialogOpen(false);
      setDuplicates([]);
      router.refresh();
    });
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitClient(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            Manage agency client profiles, duplicate checks, and passport validity.
          </p>
        </div>

        {canManage ? (
          <Button onClick={openCreateDialog}>
            <Plus />
            Add client
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-muted-foreground" />
            Client Directory ({filteredClients.length})
          </CardTitle>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, or passport..."
              className="ps-9"
            />
          </div>
        </CardHeader>

        <CardContent>
          {filteredClients.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {search
                ? "No clients match your search."
                : "No clients added yet. Add your first client to get started."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-3 pe-4 text-start font-medium">Full name</th>
                    <th className="py-3 pe-4 text-start font-medium">Phone</th>
                    <th className="py-3 pe-4 text-start font-medium">Passport no.</th>
                    <th className="py-3 pe-4 text-start font-medium">Passport expiry</th>
                    {canManage ? (
                      <th className="py-3 text-end font-medium">Actions</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredClients.map((client) => (
                    <tr key={client.id} className="hover:bg-muted/40">
                      <td className="py-3 pe-4 font-medium text-foreground">
                        {client.fullName}
                      </td>
                      <td className="py-3 pe-4 text-muted-foreground">
                        {client.phone || "—"}
                      </td>
                      <td className="py-3 pe-4 font-mono text-xs text-foreground">
                        {client.passportNumber || "—"}
                      </td>
                      <td className="py-3 pe-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-muted-foreground">
                            {formatDisplayDate(client.passportExpiry)}
                          </span>
                          {client.isPassportExpired ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : client.isPassportExpiringSoon ? (
                            <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="size-3" />
                              {client.passportDaysRemaining}d left (&lt;180d)
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      {canManage ? (
                        <td className="py-3 text-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(client)}
                          >
                            <Pencil />
                            Edit
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingClient ? "Edit client" : "Add new client"}
            </DialogTitle>
            <DialogDescription>
              Phone numbers are automatically normalized and checked for duplicates.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {duplicates.length > 0 ? (
              <Alert variant="destructive">
                <AlertTriangle />
                <AlertTitle>Possible duplicate client found</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>
                    Matches existing record:{" "}
                    {duplicates
                      .map(
                        (d) =>
                          `${d.fullName}${d.phone ? ` (${d.phone})` : ""}${
                            d.passportNumber ? ` [${d.passportNumber}]` : ""
                          }`
                      )
                      .join(", ")}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => submitClient(true)}
                  >
                    {isPending ? <Spinner /> : null}
                    Save anyway
                  </Button>
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="client-full-name">Full name</Label>
              <Input
                id="client-full-name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Client full name"
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="client-phone">Phone</Label>
              <Input
                id="client-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 01712345678"
                disabled={isPending}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="client-passport">Passport number</Label>
                <Input
                  id="client-passport"
                  value={form.passportNumber}
                  onChange={(e) =>
                    setForm({ ...form, passportNumber: e.target.value })
                  }
                  placeholder="e.g. A12345678"
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="client-passport-expiry">Passport expiry</Label>
                <Input
                  id="client-passport-expiry"
                  type="date"
                  value={form.passportExpiry}
                  onChange={(e) =>
                    setForm({ ...form, passportExpiry: e.target.value })
                  }
                  disabled={isPending}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                {editingClient ? "Save changes" : "Add client"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
