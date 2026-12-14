"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Plus, Search } from "lucide-react";
import { toast } from "sonner";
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
  CASE_STAGE_LABELS,
  CASE_STAGES,
  CASE_TYPES,
  DESTINATION_COUNTRIES,
} from "@/lib/checklist-presets";
import { createCaseAction } from "@/modules/cases/cases.actions";

function getStageBadgeVariant(stage) {
  if (stage === "approved") return "default";
  if (stage === "rejected") return "destructive";
  if (stage === "under_review" || stage === "submitted") return "secondary";
  return "outline";
}

function getReadinessColorClass(score) {
  if (score >= 80) return "border-emerald-500/50 text-emerald-700 dark:text-emerald-400";
  if (score >= 50) return "border-amber-500/50 text-amber-700 dark:text-amber-400";
  return "border-destructive/50 text-destructive";
}

export function CasesClient({
  initialCases,
  clients,
  staffMembers,
  canManage,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const [form, setForm] = useState({
    clientId: clients[0]?.id ? String(clients[0].id) : "",
    destinationCountry: DESTINATION_COUNTRIES[0],
    caseType: CASE_TYPES[0],
    travelDate: "",
    assignedStaffId: "",
  });

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialCases.filter((c) => {
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.caseNumber?.toLowerCase().includes(q) ||
        c.clientName?.toLowerCase().includes(q) ||
        c.destinationCountry?.toLowerCase().includes(q) ||
        c.caseType?.toLowerCase().includes(q)
      );
    });
  }, [initialCases, search, stageFilter]);

  function openCreateDialog() {
    setForm({
      clientId: clients[0]?.id ? String(clients[0].id) : "",
      destinationCountry: DESTINATION_COUNTRIES[0],
      caseType: CASE_TYPES[0],
      travelDate: "",
      assignedStaffId: "",
    });
    setDialogOpen(true);
  }

  function handleCreateCase(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCaseAction({
        ...form,
        clientId: Number(form.clientId),
        assignedStaffId: form.assignedStaffId ? Number(form.assignedStaffId) : null,
      });

      if (!res.success) {
        toast.error(res.message || "Unable to create visa case.");
        return;
      }

      toast.success(`Created case ${res.data.caseNumber}`);
      setDialogOpen(false);
      router.push(`/dashboard/cases/${res.data.id}`);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Visa Cases</h1>
          <p className="text-sm text-muted-foreground">
            Track case stages, country checklists, and visa readiness scores.
          </p>
        </div>

        {canManage ? (
          <Button onClick={openCreateDialog} disabled={clients.length === 0}>
            <Plus />
            New Visa Case
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Briefcase className="size-4 text-muted-foreground" />
            Case Pipeline ({filteredCases.length})
          </CardTitle>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search case, client, country..."
                className="ps-9"
              />
            </div>

            <select
              aria-label="Filter by stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
            >
              <option value="all">All stages</option>
              {CASE_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {CASE_STAGE_LABELS[stage]}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {filteredCases.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {clients.length === 0
                ? "Add a client first before creating a visa case."
                : "No visa cases match your current filters."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-3 pe-4 text-start font-medium">Case #</th>
                    <th className="py-3 pe-4 text-start font-medium">Client</th>
                    <th className="py-3 pe-4 text-start font-medium">Country</th>
                    <th className="py-3 pe-4 text-start font-medium">Service</th>
                    <th className="py-3 pe-4 text-start font-medium">Assigned Staff</th>
                    <th className="py-3 pe-4 text-start font-medium">Stage</th>
                    <th className="py-3 text-end font-medium">Readiness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCases.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/40">
                      <td className="py-3 pe-4 font-mono text-xs font-medium">
                        <Link
                          href={`/dashboard/cases/${c.id}`}
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          {c.caseNumber}
                        </Link>
                      </td>
                      <td className="py-3 pe-4 font-medium text-foreground">
                        {c.clientName}
                      </td>
                      <td className="py-3 pe-4 text-muted-foreground">
                        {c.destinationCountry}
                      </td>
                      <td className="py-3 pe-4 text-muted-foreground">
                        {c.caseType}
                      </td>
                      <td className="py-3 pe-4 text-muted-foreground">
                        {c.assignedStaffName || "Unassigned"}
                      </td>
                      <td className="py-3 pe-4">
                        <Badge variant={getStageBadgeVariant(c.stage)}>
                          {CASE_STAGE_LABELS[c.stage] || c.stage}
                        </Badge>
                      </td>
                      <td className="py-3 text-end">
                        <Badge
                          variant="outline"
                          className={getReadinessColorClass(c.readinessScore)}
                        >
                          {c.readinessScore}%
                        </Badge>
                      </td>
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
            <DialogTitle>New Visa Case</DialogTitle>
            <DialogDescription>
              A sequential case number and country-specific checklist will be generated.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCase} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="case-client">Client</Label>
              <select
                id="case-client"
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                disabled={isPending}
                required
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
              >
                {clients.map((client) => (
                  <option key={client.id} value={String(client.id)}>
                    {client.fullName}
                    {client.passportNumber ? ` (${client.passportNumber})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-country">Destination country</Label>
                <select
                  id="case-country"
                  value={form.destinationCountry}
                  onChange={(e) =>
                    setForm({ ...form, destinationCountry: e.target.value })
                  }
                  disabled={isPending}
                  required
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {DESTINATION_COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-type">Service type</Label>
                <select
                  id="case-type"
                  value={form.caseType}
                  onChange={(e) =>
                    setForm({ ...form, caseType: e.target.value })
                  }
                  disabled={isPending}
                  required
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {CASE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-travel-date">Travel date</Label>
                <Input
                  id="case-travel-date"
                  type="date"
                  value={form.travelDate}
                  onChange={(e) =>
                    setForm({ ...form, travelDate: e.target.value })
                  }
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-staff">Assigned staff</Label>
                <select
                  id="case-staff"
                  value={form.assignedStaffId}
                  onChange={(e) =>
                    setForm({ ...form, assignedStaffId: e.target.value })
                  }
                  disabled={isPending}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  <option value="">Unassigned</option>
                  {staffMembers.map((member) => (
                    <option key={member.id} value={String(member.id)}>
                      {member.name}
                    </option>
                  ))}
                </select>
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
                Create case
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
