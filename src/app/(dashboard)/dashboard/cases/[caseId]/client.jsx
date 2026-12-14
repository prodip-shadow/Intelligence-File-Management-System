"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Plane,
  Plus,
  ShieldAlert,
  Upload,
  XCircle,
} from "lucide-react";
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
import { CASE_STAGE_LABELS, CASE_STAGES } from "@/lib/checklist-presets";
import {
  downloadInvoicePdf,
  downloadPaymentReceiptPdf,
} from "@/lib/pdf-generator";
import {
  updateCaseStageAction,
  uploadChecklistDocumentAction,
  verifyChecklistItemAction,
} from "@/modules/cases/cases.actions";
import {
  createBookingAction,
  createInvoiceAction,
  recordPaymentAction,
} from "@/modules/finance/finance.actions";
import {
  BOOKING_STATUSES,
  BOOKING_TYPES,
  PAYMENT_METHODS,
} from "@/modules/finance/finance.validation";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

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

export function CaseDetailClient({
  detail,
  organization,
  staffMembers,
  canManageCases,
  canVerifyDocs,
  canManageBookings,
  canViewFinance,
  canManageFinance,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { caseData, client, checklistItems, history, bookings, invoices, readiness } =
    detail;
  const currency = organization?.currency || "BDT";

  const [stage, setStage] = useState(caseData.stage);
  const [assignedStaffId, setAssignedStaffId] = useState(
    caseData.assignedStaffId ? String(caseData.assignedStaffId) : ""
  );
  const [remark, setRemark] = useState("");

  // Rejection dialog state
  const [rejectItem, setRejectItem] = useState(null);
  const [rejectionNote, setRejectionNote] = useState("");

  // Booking dialog state
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    bookingType: "flight",
    provider: "",
    referenceCode: "",
    costAmount: "",
    sellAmount: "",
    status: "confirmed",
  });

  // Invoice dialog state
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    totalAmount: "",
    dueDate: "",
  });

  // Payment dialog state
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "cash",
    reference: "",
  });

  const liveBookingProfit =
    Number(bookingForm.sellAmount || 0) - Number(bookingForm.costAmount || 0);
  const isBookingLoss =
    bookingForm.sellAmount !== "" &&
    bookingForm.costAmount !== "" &&
    liveBookingProfit < 0;

  function handleCreateBooking(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createBookingAction({
        caseId: caseData.id,
        ...bookingForm,
        costAmount: Number(bookingForm.costAmount),
        sellAmount: Number(bookingForm.sellAmount),
      });
      if (!res.success) {
        toast.error(res.message || "Unable to add booking.");
        return;
      }
      toast.success("Booking added.");
      setBookingDialogOpen(false);
      setBookingForm({
        bookingType: "flight",
        provider: "",
        referenceCode: "",
        costAmount: "",
        sellAmount: "",
        status: "confirmed",
      });
      router.refresh();
    });
  }

  function handleCreateInvoice(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createInvoiceAction({
        caseId: caseData.id,
        totalAmount: Number(invoiceForm.totalAmount),
        dueDate: invoiceForm.dueDate,
      });
      if (!res.success) {
        toast.error(res.message || "Unable to issue invoice.");
        return;
      }
      toast.success(`Issued invoice ${res.data.invoiceNumber}`);
      setInvoiceDialogOpen(false);
      setInvoiceForm({ totalAmount: "", dueDate: "" });
      router.refresh();
    });
  }

  function handleRecordPayment(e) {
    e.preventDefault();
    if (!paymentInvoice) return;
    startTransition(async () => {
      const res = await recordPaymentAction({
        invoiceId: paymentInvoice.id,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        reference: paymentForm.reference,
      });
      if (!res.success) {
        toast.error(res.message || "Unable to record payment.");
        return;
      }
      toast.success("Payment recorded.");
      setPaymentInvoice(null);
      router.refresh();
    });
  }

  function handleStageUpdate(e) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateCaseStageAction({
        caseId: caseData.id,
        stage,
        assignedStaffId: assignedStaffId ? Number(assignedStaffId) : null,
        remark,
      });

      if (!res.success) {
        toast.error(res.message || "Unable to update case stage.");
        return;
      }

      toast.success("Case stage updated.");
      setRemark("");
      router.refresh();
    });
  }

  function handleFileUpload(itemId, file) {
    if (!file) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.append("caseId", String(caseData.id));
      formData.append("itemId", String(itemId));
      formData.append("file", file);

      const res = await uploadChecklistDocumentAction(formData);
      if (!res.success) {
        toast.error(res.message || "Document upload failed.");
        return;
      }

      toast.success(`Uploaded (${res.data.detectedMime})`);
      router.refresh();
    });
  }

  function handleVerify(itemId) {
    startTransition(async () => {
      const res = await verifyChecklistItemAction({
        caseId: caseData.id,
        itemId,
        status: "verified",
      });

      if (!res.success) {
        toast.error(res.message || "Unable to verify document.");
        return;
      }

      toast.success("Document verified.");
      router.refresh();
    });
  }

  function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectItem) return;

    startTransition(async () => {
      const res = await verifyChecklistItemAction({
        caseId: caseData.id,
        itemId: rejectItem.id,
        status: "rejected",
        rejectionNote,
      });

      if (!res.success) {
        toast.error(res.message || "Unable to reject document.");
        return;
      }

      toast.success("Document rejected with feedback.");
      setRejectItem(null);
      setRejectionNote("");
      router.refresh();
    });
  }

  const barColorClass =
    readiness.score >= 80
      ? "bg-emerald-600"
      : readiness.score >= 50
        ? "bg-amber-500"
        : "bg-destructive";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/dashboard/cases"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Visa Cases
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-xl font-semibold tracking-tight">
              {caseData.caseNumber}
            </h1>
            <Badge>{CASE_STAGE_LABELS[caseData.stage] || caseData.stage}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {client?.fullName} • {caseData.destinationCountry} • {caseData.caseType}
          </p>
        </div>
      </div>

      {/* Readiness Score + Stage Controls */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="size-4 text-muted-foreground" />
              Visa Readiness Score
            </CardTitle>
            <Badge
              variant={
                readiness.level === "Ready"
                  ? "default"
                  : readiness.level === "Moderate"
                    ? "secondary"
                    : "destructive"
              }
            >
              {readiness.score}% — {readiness.level}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all ${barColorClass}`}
                style={{ width: `${readiness.score}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-md border border-border p-2.5">
                <p className="text-muted-foreground">Passport</p>
                <p className="mt-1 font-medium">
                  {readiness.breakdown.passport.score}/
                  {readiness.breakdown.passport.max}
                </p>
              </div>
              <div className="rounded-md border border-border p-2.5">
                <p className="text-muted-foreground">Checklist</p>
                <p className="mt-1 font-medium">
                  {readiness.breakdown.checklist.score}/
                  {readiness.breakdown.checklist.max}
                </p>
              </div>
              <div className="rounded-md border border-border p-2.5">
                <p className="text-muted-foreground">Booking</p>
                <p className="mt-1 font-medium">
                  {readiness.breakdown.booking.score}/
                  {readiness.breakdown.booking.max}
                </p>
              </div>
              <div className="rounded-md border border-border p-2.5">
                <p className="text-muted-foreground">Payment</p>
                <p className="mt-1 font-medium">
                  {readiness.breakdown.payment.score}/
                  {readiness.breakdown.payment.max}
                </p>
              </div>
            </div>

            {readiness.risks.length > 0 ? (
              <Alert variant="destructive">
                <AlertTriangle />
                <AlertTitle>Risk Factors</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc space-y-1 ps-4">
                    {readiness.risks.map((risk) => (
                      <li key={risk}>{risk}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            ) : (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                All readiness checks passed.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Stage Pipeline &amp; Staff Assignment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStageUpdate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="stage-select">Stage</Label>
                  <select
                    id="stage-select"
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    disabled={isPending || !canManageCases}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50 dark:border-white/20 dark:bg-input/30"
                  >
                    {CASE_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {CASE_STAGE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assigned-staff-select">Assigned Staff</Label>
                  <select
                    id="assigned-staff-select"
                    value={assignedStaffId}
                    onChange={(e) => setAssignedStaffId(e.target.value)}
                    disabled={isPending || !canManageCases}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50 dark:border-white/20 dark:bg-input/30"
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

              <div className="space-y-2">
                <Label htmlFor="stage-remark">Transition remark</Label>
                <Input
                  id="stage-remark"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Optional note for case history timeline..."
                  disabled={isPending || !canManageCases}
                />
              </div>

              {canManageCases ? (
                <Button type="submit" disabled={isPending}>
                  {isPending ? <Spinner /> : null}
                  Save stage &amp; assignment
                </Button>
              ) : null}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Document Checklist Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCheck2 className="size-4 text-muted-foreground" />
            Document Checklist &amp; Magic-Byte Vault ({checklistItems.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-3 pe-4 text-start font-medium">Document</th>
                  <th className="py-3 pe-4 text-start font-medium">Status</th>
                  <th className="py-3 pe-4 text-start font-medium">File / Magic MIME</th>
                  <th className="py-3 text-end font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {checklistItems.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/40">
                    <td className="py-3 pe-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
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
                          Rejection note: {item.rejectionNote}
                        </p>
                      ) : null}
                    </td>

                    <td className="py-3 pe-4">{getItemStatusBadge(item.status)}</td>

                    <td className="py-3 pe-4">
                      {item.fileUrl ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={item.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                          >
                            View file
                            <ExternalLink className="size-3" />
                          </a>
                          {item.detectedMime ? (
                            <Badge variant="secondary" className="font-mono text-[11px]">
                              {item.detectedMime}
                            </Badge>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No file uploaded
                        </span>
                      )}
                    </td>

                    <td className="py-3 text-end">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {canManageCases ? (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                            <Upload className="size-3.5" />
                            <span>{item.fileUrl ? "Re-upload" : "Upload"}</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                              className="sr-only"
                              disabled={isPending}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                handleFileUpload(item.id, file);
                              }}
                            />
                          </label>
                        ) : null}

                        {canVerifyDocs && item.fileUrl ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending || item.status === "verified"}
                              onClick={() => handleVerify(item.id)}
                            >
                              <CheckCircle2 className="text-emerald-600" />
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isPending}
                              onClick={() => {
                                setRejectItem(item);
                                setRejectionNote(item.rejectionNote || "");
                              }}
                            >
                              <XCircle className="text-destructive" />
                              Reject
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Bookings & Billing Section */}
      {canManageBookings || canViewFinance || canManageFinance ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Plane className="size-4 text-muted-foreground" />
                Bookings ({bookings.length})
              </CardTitle>
              {canManageBookings ? (
                <Button size="sm" onClick={() => setBookingDialogOpen(true)}>
                  <Plus />
                  Add booking
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-3">
              {bookings.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No bookings attached to this case yet.
                </p>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium capitalize">
                          {b.bookingType}
                        </span>
                        <Badge variant="outline">{b.status}</Badge>
                        {b.margin?.isLoss ? (
                          <Badge variant="destructive">Loss Alert</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {b.provider}
                        {b.referenceCode ? ` • Ref: ${b.referenceCode}` : ""}
                      </p>
                    </div>
                    <div className="font-mono text-xs sm:text-end">
                      <p>
                        Cost: {currency} {Number(b.costAmount).toFixed(2)}
                      </p>
                      <p className="font-medium">
                        Sell: {currency} {Number(b.sellAmount).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4 text-muted-foreground" />
                Invoices &amp; Payments ({invoices.length})
              </CardTitle>
              {canManageFinance ? (
                <Button size="sm" onClick={() => setInvoiceDialogOpen(true)}>
                  <Plus />
                  Issue invoice
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-3">
              {invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No invoices issued for this case yet.
                </p>
              ) : (
                invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="space-y-2 rounded-lg border border-border p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {inv.invoiceNumber}
                          </span>
                          <Badge
                            variant={
                              inv.status === "paid"
                                ? "default"
                                : inv.status === "partial"
                                  ? "secondary"
                                  : "destructive"
                            }
                          >
                            {inv.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Total: {currency} {Number(inv.totalAmount).toFixed(2)}{" "}
                          • Due: {currency} {Number(inv.dueAmount).toFixed(2)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            downloadInvoicePdf({
                              organization,
                              client,
                              caseData,
                              invoice: inv,
                              payments: inv.payments || [],
                            })
                          }
                        >
                          <Download />
                          PDF
                        </Button>
                        {canManageFinance && inv.dueAmount > 0 ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPaymentInvoice(inv);
                              setPaymentForm({
                                amount: String(inv.dueAmount),
                                method: "cash",
                                reference: "",
                              });
                            }}
                          >
                            <CreditCard />
                            Pay
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {inv.payments && inv.payments.length > 0 ? (
                      <div className="space-y-1 border-t border-border pt-2">
                        {inv.payments.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between text-xs text-muted-foreground"
                          >
                            <span>
                              {currency} {Number(p.amount).toFixed(2)} (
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
                                  caseData,
                                  invoice: inv,
                                  payment: p,
                                })
                              }
                            >
                              <Download className="size-3" />
                              Receipt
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
      ) : null}

      {/* Immutable Case History Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-muted-foreground" />
            Case History Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No history recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-1 rounded-lg border border-border p-3 sm:flex-row sm:items-center"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {entry.fromStage ? (
                        <>
                          <span className="text-muted-foreground">
                            {CASE_STAGE_LABELS[entry.fromStage] || entry.fromStage}
                          </span>
                          <span className="text-muted-foreground">→</span>
                        </>
                      ) : null}
                      <span>
                        {CASE_STAGE_LABELS[entry.toStage] || entry.toStage}
                      </span>
                    </div>
                    {entry.remark ? (
                      <p className="text-xs text-muted-foreground">{entry.remark}</p>
                    ) : null}
                  </div>

                  <div className="text-xs text-muted-foreground sm:text-end">
                    <p className="font-medium text-foreground">{entry.changedByName}</p>
                    <p>{formatDateTime(entry.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Document Dialog */}
      <Dialog
        open={Boolean(rejectItem)}
        onOpenChange={(open) => {
          if (!open) setRejectItem(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject document</DialogTitle>
            <DialogDescription>
              Provide a clear reason so the client or staff can re-upload{" "}
              {rejectItem?.title}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-note">Rejection note</Label>
              <Input
                id="rejection-note"
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                placeholder="e.g. Document is blurry or missing signature"
                disabled={isPending}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectItem(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Reject document
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add booking</DialogTitle>
            <DialogDescription>
              Record flight, hotel, insurance, or tour booking for {caseData.caseNumber}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBooking} className="space-y-4">
            {isBookingLoss ? (
              <Alert variant="destructive">
                <AlertTriangle />
                <AlertTitle>Loss Alert</AlertTitle>
                <AlertDescription>
                  Sell amount is lower than cost ({currency}{" "}
                  {liveBookingProfit.toFixed(2)} margin).
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-booking-type">Type</Label>
                <select
                  id="case-booking-type"
                  value={bookingForm.bookingType}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, bookingType: e.target.value })
                  }
                  disabled={isPending}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm capitalize text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {BOOKING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-booking-status">Status</Label>
                <select
                  id="case-booking-status"
                  value={bookingForm.status}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, status: e.target.value })
                  }
                  disabled={isPending}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm capitalize text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-booking-provider">Provider</Label>
                <Input
                  id="case-booking-provider"
                  value={bookingForm.provider}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, provider: e.target.value })
                  }
                  placeholder="e.g. Emirates / Marriott"
                  disabled={isPending}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-booking-ref">PNR / Reference</Label>
                <Input
                  id="case-booking-ref"
                  value={bookingForm.referenceCode}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      referenceCode: e.target.value,
                    })
                  }
                  placeholder="Optional"
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-booking-cost">Cost ({currency})</Label>
                <Input
                  id="case-booking-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={bookingForm.costAmount}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, costAmount: e.target.value })
                  }
                  disabled={isPending}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-booking-sell">Sell ({currency})</Label>
                <Input
                  id="case-booking-sell"
                  type="number"
                  step="0.01"
                  min="0"
                  value={bookingForm.sellAmount}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, sellAmount: e.target.value })
                  }
                  disabled={isPending}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBookingDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Save booking
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Issue Invoice Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Issue invoice</DialogTitle>
            <DialogDescription>
              Generate a sequential invoice for {caseData.caseNumber}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateInvoice} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="case-invoice-total">
                Total amount ({currency})
              </Label>
              <Input
                id="case-invoice-total"
                type="number"
                step="0.01"
                min="0.01"
                value={invoiceForm.totalAmount}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, totalAmount: e.target.value })
                }
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="case-invoice-due">Due date</Label>
              <Input
                id="case-invoice-due"
                type="date"
                value={invoiceForm.dueDate}
                onChange={(e) =>
                  setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })
                }
                disabled={isPending}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInvoiceDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Issue invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog
        open={Boolean(paymentInvoice)}
        onOpenChange={(open) => {
          if (!open) setPaymentInvoice(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Record payment — {paymentInvoice?.invoiceNumber}
            </DialogTitle>
            <DialogDescription>
              Remaining balance: {currency}{" "}
              {Number(paymentInvoice?.dueAmount || 0).toFixed(2)}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="case-pay-amount">Amount ({currency})</Label>
              <Input
                id="case-pay-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={paymentForm.amount}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, amount: e.target.value })
                }
                disabled={isPending}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="case-pay-method">Method</Label>
                <select
                  id="case-pay-method"
                  value={paymentForm.method}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, method: e.target.value })
                  }
                  disabled={isPending}
                  className="flex h-9 w-full rounded-md border border-border bg-background px-3 py-1 text-sm uppercase text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-white/20 dark:bg-input/30"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="case-pay-ref">Reference</Label>
                <Input
                  id="case-pay-ref"
                  value={paymentForm.reference}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, reference: e.target.value })
                  }
                  placeholder="TrxID / Cheque #"
                  disabled={isPending}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaymentInvoice(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? <Spinner /> : null}
                Record payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
