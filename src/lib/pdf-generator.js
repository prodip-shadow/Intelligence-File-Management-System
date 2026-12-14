import { jsPDF } from "jspdf";

function formatMoney(amount, currency = "BDT") {
  const num = Number(amount || 0);
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPdfDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function hexToRgb(hex) {
  const cleaned = String(hex || "").replace("#", "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return [
      Number.parseInt(cleaned.slice(0, 2), 16),
      Number.parseInt(cleaned.slice(2, 4), 16),
      Number.parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return [15, 23, 42];
}

export function downloadInvoicePdf({
  organization,
  client,
  caseData,
  invoice,
  payments = [],
}) {
  const doc = new jsPDF();
  const currency = organization?.currency || "BDT";
  const [r, g, b] = hexToRgb(organization?.brandColor);

  // Branded top bar
  doc.setFillColor(r, g, b);
  doc.rect(0, 0, 210, 18, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(organization?.name || "Agency Invoice", 14, 12);

  doc.setFontSize(10);
  doc.text("INVOICE", 196, 12, { align: "right" });

  // Metadata
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(`Invoice #: ${invoice.invoiceNumber}`, 14, 30);
  doc.setFont("helvetica", "normal");
  doc.text(`Status: ${String(invoice.status || "").toUpperCase()}`, 14, 36);
  doc.text(`Issued: ${formatPdfDate(invoice.createdAt)}`, 14, 42);
  doc.text(`Due Date: ${formatPdfDate(invoice.dueDate)}`, 14, 48);

  // Client & Case info
  doc.setFont("helvetica", "bold");
  doc.text("Billed To:", 120, 30);
  doc.setFont("helvetica", "normal");
  doc.text(client?.fullName || invoice.clientName || "Client", 120, 36);
  if (client?.phone || invoice.clientPhone) {
    doc.text(`Phone: ${client?.phone || invoice.clientPhone}`, 120, 42);
  }
  if (caseData?.caseNumber || invoice.caseNumber) {
    doc.text(
      `Case: ${caseData?.caseNumber || invoice.caseNumber}`,
      120,
      48
    );
  }

  // Summary Box
  const total = Number(invoice.totalAmount || 0);
  const paid = Number(invoice.paidAmount || 0);
  const due = Math.max(0, total - paid);

  doc.setDrawColor(229, 231, 235);
  doc.setFillColor(249, 250, 251);
  doc.rect(14, 60, 182, 28, "FD");

  doc.setFont("helvetica", "bold");
  doc.text("Service / Case Summary", 18, 68);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${caseData?.destinationCountry || invoice.destinationCountry || ""} ${
      caseData?.caseType || invoice.caseType || "Case Services"
    }`.trim(),
    18,
    75
  );

  doc.text(`Total: ${formatMoney(total, currency)}`, 192, 68, {
    align: "right",
  });
  doc.text(`Paid: ${formatMoney(paid, currency)}`, 192, 75, {
    align: "right",
  });
  doc.setFont("helvetica", "bold");
  doc.text(`Balance Due: ${formatMoney(due, currency)}`, 192, 83, {
    align: "right",
  });

  // Payment History
  let y = 102;
  doc.setFont("helvetica", "bold");
  doc.text("Payment History", 14, y);
  y += 6;

  if (payments.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.text("No payments recorded yet.", 14, y);
  } else {
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    doc.text("Date", 14, y);
    doc.text("Method", 55, y);
    doc.text("Reference", 95, y);
    doc.text("Recorded By", 135, y);
    doc.text("Amount", 196, y, { align: "right" });
    y += 3;
    doc.line(14, y, 196, y);
    y += 5;

    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "normal");
    for (const p of payments) {
      doc.text(formatPdfDate(p.paidAt), 14, y);
      doc.text(String(p.method || "").toUpperCase(), 55, y);
      doc.text(String(p.reference || "—").slice(0, 18), 95, y);
      doc.text(String(p.recordedByName || "—").slice(0, 20), 135, y);
      doc.text(formatMoney(p.amount, currency), 196, y, { align: "right" });
      y += 6;
    }
  }

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export function downloadPaymentReceiptPdf({
  organization,
  client,
  caseData,
  invoice,
  payment,
}) {
  const doc = new jsPDF();
  const currency = organization?.currency || "BDT";
  const [r, g, b] = hexToRgb(organization?.brandColor);

  doc.setFillColor(r, g, b);
  doc.rect(0, 0, 210, 18, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(organization?.name || "Payment Receipt", 14, 12);
  doc.setFontSize(10);
  doc.text("PAYMENT RECEIPT", 196, 12, { align: "right" });

  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(`Receipt #: RCPT-${payment.id}`, 14, 32);
  doc.setFont("helvetica", "normal");
  doc.text(`Invoice #: ${invoice.invoiceNumber}`, 14, 38);
  doc.text(`Payment Date: ${formatPdfDate(payment.paidAt)}`, 14, 44);
  doc.text(`Method: ${String(payment.method || "").toUpperCase()}`, 14, 50);
  if (payment.reference) {
    doc.text(`Reference: ${payment.reference}`, 14, 56);
  }

  doc.setFont("helvetica", "bold");
  doc.text("Received From:", 120, 32);
  doc.setFont("helvetica", "normal");
  doc.text(client?.fullName || invoice.clientName || "Client", 120, 38);
  if (caseData?.caseNumber || invoice.caseNumber) {
    doc.text(
      `Case: ${caseData?.caseNumber || invoice.caseNumber}`,
      120,
      44
    );
  }
  doc.text(`Recorded By: ${payment.recordedByName || "Staff"}`, 120, 50);

  const total = Number(invoice.totalAmount || 0);
  const paid = Number(invoice.paidAmount || 0);
  const due = Math.max(0, total - paid);

  doc.setDrawColor(229, 231, 235);
  doc.setFillColor(249, 250, 251);
  doc.rect(14, 68, 182, 32, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Amount Received:", 18, 78);
  doc.text(formatMoney(payment.amount, currency), 192, 78, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Invoice Total: ${formatMoney(total, currency)}`, 18, 88);
  doc.text(`Remaining Balance: ${formatMoney(due, currency)}`, 192, 88, {
    align: "right",
  });

  doc.save(`RECEIPT-${invoice.invoiceNumber}-${payment.id}.pdf`);
}
