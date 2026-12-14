"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CreditCard,
  Download,
  FileText,
  Plane,
  Wallet,
} from "lucide-react";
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
  downloadInvoicePdf,
  downloadPaymentReceiptPdf,
} from "@/lib/pdf-generator";
import { recordPaymentAction } from "@/modules/finance/finance.actions";
import { PAYMENT_METHODS } from "@/modules/finance/finance.validation";

function formatMoney(amount, currency = "BDT") {
  return `${currency} ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function FinanceClient({
  overview,
  organization,
  canManageFinance,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("invoices");
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    method: "cash",
    reference: "",
  });

  const currency = organization?.currency || "BDT";
  const { summary, invoices, bookings } = overview;

  function openPaymentDialog(invoice) {
    setPaymentInvoice(invoice);
    setPaymentForm({
      amount: String(invoice.dueAmount || ""),
      method: "cash",
      reference: "",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Finance &amp; Bookings
          </h1>
          <p className="text-sm text-muted-foreground">
            Track agency invoices, payment collections, and booking profit margins.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "invoices" ? "default" : "outline"}
            onClick={() => setActiveTab("invoices")}
          >
            <FileText />
            Invoices &amp; Payments
          </Button>
          <Button
            variant={activeTab === "bookings" ? "default" : "outline"}
            onClick={() => setActiveTab("bookings")}
          >
            <Plane />
            Bookings ({bookings.length})
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xl font-semibold">
              {formatMoney(summary.totalRevenue, currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Collected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xl font-semibold text-emerald-600 dark:text-emerald-400">
              {formatMoney(summary.collectedAmount, currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Outstanding Dues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xl font-semibold text-amber-600 dark:text-amber-400">
              {formatMoney(summary.outstandingDues, currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Net Booking Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`font-mono text-xl font-semibold ${
                summary.netBookingProfit < 0
                  ? "text-destructive"
                  : "text-foreground"
              }`}
            >
              {formatMoney(summary.netBookingProfit, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {activeTab === "invoices" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="size-4 text-muted-foreground" />
              Invoices &amp; Payment Ledger ({invoices.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No invoices issued yet. Open a Visa Case to issue an invoice.
              </div>
            ) : (
              <div className="space-y-4">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="space-y-3 rounded-lg border border-border p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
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
                          <Link
                            href={`/dashboard/cases/${inv.caseId}`}
                            className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                          >
                            {inv.caseNumber}
                          </Link>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {inv.clientName} • Total:{" "}
                          {formatMoney(inv.totalAmount, currency)} • Paid:{" "}
                          {formatMoney(inv.paidAmount, currency)} • Due:{" "}
                          <span className="font-medium text-foreground">
                            {formatMoney(inv.dueAmount, currency)}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            downloadInvoicePdf({
                              organization,
                              invoice: inv,
                              payments: inv.payments || [],
                            })
                          }
                        >
                          <Download />
                          Invoice PDF
                        </Button>
                        {canManageFinance && inv.dueAmount > 0 ? (
                          <Button
                            size="sm"
                            onClick={() => openPaymentDialog(inv)}
                          >
                            <CreditCard />
                            Record payment
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {inv.payments && inv.payments.length > 0 ? (
                      <div className="border-t border-border pt-2">
                        <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                          Payments ({inv.payments.length})
                        </p>
                        <div className="space-y-1.5">
                          {inv.payments.map((p) => (
                            <div
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded bg-muted/40 px-3 py-1.5 text-xs"
                            >
                              <span>
                                <span className="font-mono font-medium">
                                  {formatMoney(p.amount, currency)}
                                </span>{" "}
                                via{" "}
                                <span className="uppercase">{p.method}</span>
                                {p.reference ? ` (${p.reference})` : ""} •{" "}
                                <span className="text-muted-foreground">
                                  by {p.recordedByName}
                                </span>
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-xs"
                                onClick={() =>
                                  downloadPaymentReceiptPdf({
                                    organization,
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
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plane className="size-4 text-muted-foreground" />
              Bookings &amp; Margins ({bookings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bookings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No bookings recorded yet. Open a Visa Case to add flight, hotel,
                insurance, or tour bookings.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-3 pe-4 text-start font-medium">Case #</th>
                      <th className="py-3 pe-4 text-start font-medium">Client</th>
                      <th className="py-3 pe-4 text-start font-medium">Type</th>
                      <th className="py-3 pe-4 text-start font-medium">Provider / Ref</th>
                      <th className="py-3 pe-4 text-end font-medium">Cost</th>
                      <th className="py-3 pe-4 text-end font-medium">Sell</th>
                      <th className="py-3 text-end font-medium">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {bookings.map((b) => (
                      <tr key={b.id} className="hover:bg-muted/40">
                        <td className="py-3 pe-4 font-mono text-xs">
                          <Link
                            href={`/dashboard/cases/${b.caseId}`}
                            className="text-primary underline-offset-4 hover:underline"
                          >
                            {b.caseNumber}
                          </Link>
                        </td>
                        <td className="py-3 pe-4 font-medium">{b.clientName}</td>
                        <td className="py-3 pe-4 capitalize text-muted-foreground">
                          {b.bookingType}
                        </td>
                        <td className="py-3 pe-4 text-muted-foreground">
                          {b.provider}
                          {b.referenceCode ? ` (${b.referenceCode})` : ""}
                        </td>
                        <td className="py-3 pe-4 text-end font-mono text-xs">
                          {formatMoney(b.costAmount, currency)}
                        </td>
                        <td className="py-3 pe-4 text-end font-mono text-xs">
                          {formatMoney(b.sellAmount, currency)}
                        </td>
                        <td className="py-3 text-end">
                          {b.margin?.isLoss ? (
                            <Badge variant="destructive">
                              <AlertTriangle className="size-3" />
                              Loss {formatMoney(b.margin.profit, currency)}
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              {formatMoney(b.margin?.profit, currency)} (
                              {b.margin?.marginPercent}%)
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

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
              Remaining balance:{" "}
              {formatMoney(paymentInvoice?.dueAmount, currency)}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="finance-pay-amount">Amount ({currency})</Label>
              <Input
                id="finance-pay-amount"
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
                <Label htmlFor="finance-pay-method">Method</Label>
                <select
                  id="finance-pay-method"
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
                <Label htmlFor="finance-pay-ref">Reference</Label>
                <Input
                  id="finance-pay-ref"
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
