"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  CheckCheck,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  LogOut,
  Plane,
  Plus,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/shared/theme-toggle";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  CASE_STAGE_LABELS,
  CASE_TYPES,
  DESTINATION_COUNTRIES,
} from "@/lib/checklist-presets";
import {
  downloadInvoicePdf,
  downloadPaymentReceiptPdf,
} from "@/lib/pdf-generator";
import { logoutAction } from "@/modules/auth/auth.actions";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/modules/notifications/notifications.actions";
import {
  createClientServiceRequestAction,
  uploadClientChecklistDocumentAction,
} from "@/modules/portal/portal.actions";

const PROGRESS_STEPS = [
  "draft",
  "documents_pending",
  "under_review",
  "submitted",
  "approved",
];

function getItemStatusBadge(status) {
  switch (status) {
    case "verified":
      return <Badge>Verified</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    case "uploaded":
      return <Badge variant="secondary">Uploaded</Badge>;
    default:
      return <Badge variant="outline">Pending</Badge>;
  }
}

function formatMoney(amount, currency = "BDT") {
  return `${currency} ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ClientPortalClient({ data, user }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { organization, client, cases, notifications } = data;

  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id || null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestForm, setRequestForm] = useState({
    destinationCountry: DESTINATION_COUNTRIES[0],
    caseType: CASE_TYPES[0],
    travelDate: "",
  });

  const [notifItems, setNotifItems] = useState(notifications || []);
  const unreadCount = notifItems.filter((n) => !n.readAt).length;

  const activeCase =
    cases.find((c) => c.id === selectedCaseId) || cases[0] || null;
  const accentColor = organization.brandColor || "#0f172a";
  const currency = organization.currency || "BDT";

  function handleLogout() {
    startTransition(async () => {
      await logoutAction();
      router.push(`/p/${organization.slug}`);
    });
  }

  function handleMarkRead(n) {
    if (!n.readAt) {
      setNotifItems((prev) =>
        prev.map((item) =>
          item.id === n.id ? { ...item, readAt: new Date() } : item
        )
      );
      startTransition(async () => {
        await markNotificationReadAction(n.id);
        router.refresh();
      });
    }
  }

  function handleMarkAllRead() {
    setNotifItems((prev) =>
      prev.map((item) => ({ ...item, readAt: item.readAt || new Date() }))
    );
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  }

  function handleCreateRequest(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createClientServiceRequestAction(requestForm);
      if (!res.success) {
        toast.error(res.message || "Unable to submit request.");
        return;
      }
      toast.success(`Request submitted (${res.data.caseNumber})`);
      setRequestOpen(false);
      setSelectedCaseId(res.data.id);
      router.refresh();
    });
  }

  function handleUpload(itemId, file) {
    if (!file) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.append("itemId", String(itemId));
      formData.append("file", file);

      const res = await uploadClientChecklistDocumentAction(formData);
      if (!res.success) {
        toast.error(res.message || "Upload failed.");
        return;
      }

      toast.success(`Uploaded (${res.data.detectedMime})`);
      router.refresh();
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Branded Top Navbar */}
      <header
        className="border-b border-white/10 text-white"
        style={{ backgroundColor: accentColor }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {organization.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={organization.logoUrl}
                alt={organization.name}
                className="size-9 rounded-lg bg-white/95 object-contain p-1"
              />
            ) : (
              <div className="flex size-9 items-center justify-center rounded-lg bg-white/20 text-xs font-semibold">
                {organization.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold">{organization.name}</p>
              <p className="text-xs text-white/80">Welcome, {user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative size-8 text-white hover:bg-white/15 hover:text-white"
                    aria-label="Notifications"
                  />
                }
              >
                <Bell className="size-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 rounded-lg">
                <DropdownMenuGroup>
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <DropdownMenuLabel className="p-0 text-xs font-semibold">
                      Notifications ({unreadCount} unread)
                    </DropdownMenuLabel>
                    {unreadCount > 0 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={handleMarkAllRead}
                      >
                        <CheckCheck className="size-3" />
                        Mark all read
                      </Button>
                    ) : null}
                  </div>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {notifItems.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifItems.slice(0, 10).map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        onClick={() => handleMarkRead(n)}
                        className="flex cursor-pointer flex-col items-start gap-0.5 py-2"
                      >
                        <span
                          className={`text-xs ${
                            n.readAt ? "text-muted-foreground" : "font-semibold"
                          }`}
                        >
                          {n.title}
                        </span>
                        <span className="line-clamp-2 text-[11px] text-muted-foreground">
                          {n.message}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle />

            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/15 hover:text-white"
              onClick={handleLogout}
              disabled={isPending}
            >
              <LogOut />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              My Visa &amp; Travel Portal
            </h1>
            <p className="text-sm text-muted-foreground">
              {client.fullName}
              {client.passportNumber ? ` • Passport: ${client.passportNumber}` : ""}
            </p>
          </div>

          <Button onClick={() => setRequestOpen(true)}>
            <Plus />
            Request New Visa Service
          </Button>
        </div>

        {cases.length === 0 ? (
          <Card>
            <CardContent className="space-y-3 p-10 text-center">
              <Briefcase className="mx-auto size-8 text-muted-foreground" />
              <p className="text-base font-medium">No active visa requests yet</p>
              <p className="text-sm text-muted-foreground">
                Submit a visa service request to receive your document checklist.
              </p>
              <Button onClick={() => setRequestOpen(true)}>
                <Plus />
                Request New Visa Service
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Case Selector */}
            <div className="flex flex-wrap gap-2">
              {cases.map((c) => (
                <Button
                  key={c.id}
                  variant={activeCase?.id === c.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCaseId(c.id)}
                >
                  <span className="font-mono">{c.caseNumber}</span>
                  <span>• {c.destinationCountry}</span>
                </Button>
              ))}
            </div>

            {activeCase ? (
              <>
                {/* Visual Stage Progress Tracker */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base">
                      {activeCase.caseNumber} — {activeCase.destinationCountry} (
                      {activeCase.caseType})
                    </CardTitle>
                    <Badge
                      variant={
                        activeCase.stage === "rejected"
                          ? "destructive"
                          : activeCase.stage === "approved"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {CASE_STAGE_LABELS[activeCase.stage] || activeCase.stage}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    {activeCase.stage === "rejected" ? (
                      <p className="text-sm text-destructive">
                        This application was marked as Rejected. Please contact{" "}
                        {organization.name} for details.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {PROGRESS_STEPS.map((step, index) => {
                          const currentIndex = PROGRESS_STEPS.indexOf(
                            activeCase.stage
                          );
                          const isDone = index <= currentIndex;
                          return (
                            <div
                              key={step}
                              className={`rounded-md border p-2.5 text-center text-xs font-medium ${
                                isDone
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border text-muted-foreground"
                              }`}
                            >
                              {CASE_STAGE_LABELS[step]}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Interactive Document Checklist */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FileCheck2 className="size-4 text-muted-foreground" />
                      Required Documents ({activeCase.checklistItems.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs text-muted-foreground">
                            <th className="py-3 pe-4 text-start font-medium">
                              Document
                            </th>
                            <th className="py-3 pe-4 text-start font-medium">
                              Status
                            </th>
                            <th className="py-3 pe-4 text-start font-medium">
                              Uploaded File
                            </th>
                            <th className="py-3 text-end font-medium">Upload</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {activeCase.checklistItems.map((item) => (
                            <tr key={item.id} className="hover:bg-muted/40">
                              <td className="py-3 pe-4">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium">
                                    {item.title}
                                  </span>
                                  {item.isMandatory ? (
                                    <Badge variant="outline" className="text-[11px]">
                                      Required
                                    </Badge>
                                  ) : null}
                                </div>
                                {item.rejectionNote ? (
                                  <p className="mt-1 text-xs text-destructive">
                                    Staff note: {item.rejectionNote}
                                  </p>
                                ) : null}
                              </td>
                              <td className="py-3 pe-4">
                                {getItemStatusBadge(item.status)}
                              </td>
                              <td className="py-3 pe-4">
                                {item.fileUrl ? (
                                  <div className="flex items-center gap-2">
                                    <a
                                      href={item.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                    >
                                      View
                                      <ExternalLink className="size-3" />
                                    </a>
                                    {item.detectedMime ? (
                                      <Badge
                                        variant="secondary"
                                        className="font-mono text-[11px]"
                                      >
                                        {item.detectedMime}
                                      </Badge>
                                    ) : null}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    Not uploaded
                                  </span>
                                )}
                              </td>
                              <td className="py-3 text-end">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                                  <Upload className="size-3.5" />
                                  <span>
                                    {item.fileUrl ? "Re-upload" : "Upload"}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                    className="sr-only"
                                    disabled={isPending || item.status === "verified"}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      handleUpload(item.id, file);
                                    }}
                                  />
                                </label>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Bookings & Invoices */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Plane className="size-4 text-muted-foreground" />
                        Confirmed Bookings ({activeCase.bookings.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {activeCase.bookings.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No bookings added yet.
                        </p>
                      ) : (
                        activeCase.bookings.map((b) => (
                          <div
                            key={b.id}
                            className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                          >
                            <div>
                              <p className="font-medium capitalize">
                                {b.bookingType} — {b.provider}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                PNR / Ref: {b.referenceCode || "Pending"}
                              </p>
                            </div>
                            <Badge variant="outline">{b.status}</Badge>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="size-4 text-muted-foreground" />
                        Invoices &amp; Receipts ({activeCase.invoices.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activeCase.invoices.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No invoices issued yet.
                        </p>
                      ) : (
                        activeCase.invoices.map((inv) => (
                          <div
                            key={inv.id}
                            className="space-y-2 rounded-lg border border-border p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm font-semibold">
                                    {inv.invoiceNumber}
                                  </span>
                                  <Badge variant="outline">{inv.status}</Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Total: {formatMoney(inv.totalAmount, currency)} •
                                  Paid: {formatMoney(inv.paidAmount, currency)} •
                                  Due: {formatMoney(inv.dueAmount, currency)}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  downloadInvoicePdf({
                                    organization,
                                    client,
                                    caseData: activeCase,
                                    invoice: inv,
                                    payments: inv.payments || [],
                                  })
                                }
                              >
                                <Download />
                                Invoice PDF
                              </Button>
                            </div>

                            {inv.payments && inv.payments.length > 0 ? (
                              <div className="space-y-1 border-t border-border pt-2">
                                {inv.payments.map((p) => (
                                  <div
                                    key={p.id}
                                    className="flex items-center justify-between text-xs text-muted-foreground"
                                  >
                                    <span>
                                      {formatMoney(p.amount, currency)} (
                                      {p.method.toUpperCase()})
                                    </span>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 px-2 text-xs"
                                      onClick={() =>
                                        downloadPaymentReceiptPdf({
                                          organization,
                                          client,
                                          caseData: activeCase,
                                          invoice: inv,
                                          payment: p,
                                        })
                                      }
                                    >
                                      <Download className="size-3" />
                                      Receipt PDF
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            ) : null}
          </div>
        )}
      </main>

      {/* Request New Visa Service Dialog */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request New Visa Service</DialogTitle>
            <DialogDescription>
              Select your destination and service type to generate your required
              document checklist.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRequest} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="portal-country">Destination country</Label>
              <select
                id="portal-country"
                value={requestForm.destinationCountry}
                onChange={(e) =>
                  setRequestForm({
                    ...requestForm,
                    destinationCountry: e.target.value,
                  })
                }
                disabled={isPending}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
              >
                {DESTINATION_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="portal-type">Service type</Label>
              <select
                id="portal-type"
                value={requestForm.caseType}
                onChange={(e) =>
                  setRequestForm({ ...requestForm, caseType: e.target.value })
                }
                disabled={isPending}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
              >
                {CASE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="portal-travel-date">
                Expected travel date (optional)
              </Label>
              <Input
                id="portal-travel-date"
                type="date"
                value={requestForm.travelDate}
                onChange={(e) =>
                  setRequestForm({ ...requestForm, travelDate: e.target.value })
                }
                disabled={isPending}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRequestOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Submit request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
