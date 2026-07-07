import { nanoid } from "nanoid";

/**
 * Pure formatting helpers used by `modules/invoices/invoice.service.ts`.
 * Kept here (payments/) rather than in the invoices module because the
 * numbering scheme is a payments-provider-level concern, not a persistence
 * concern — the invoices module owns *storing* invoices, this owns
 * *formatting* them.
 */
export function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  return `INV-${year}-${nanoid(8).toUpperCase()}`;
}

export function formatAmount(amountInPaise: number, currency: string): string {
  const amount = amountInPaise / 100;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
}

export interface ReceiptData {
  invoiceNumber: string;
  issuedAt: Date;
  billingName: string | null;
  billingEmail: string;
  lineItems: { description: string; amountInPaise: number }[];
  amountInPaise: number;
  currency: string;
}

/**
 * Renders a plain-text receipt. A full PDF pipeline is out of scope for
 * this phase (no PDF-generation dependency is installed in this backend
 * service) — see the download endpoint, which serves this as `text/plain`.
 * The Invoice record itself carries all structured data, so a PDF/branded
 * template can be layered on later without any schema changes.
 */
export function renderReceiptText(data: ReceiptData): string {
  const lines = [
    "StepUp for AI — Payment Receipt",
    "================================",
    `Invoice Number: ${data.invoiceNumber}`,
    `Issued At: ${data.issuedAt.toISOString()}`,
    `Billed To: ${data.billingName ?? data.billingEmail} (${data.billingEmail})`,
    "",
    "Line Items:",
    ...data.lineItems.map((item) => `  - ${item.description}: ${formatAmount(item.amountInPaise, data.currency)}`),
    "",
    `Total: ${formatAmount(data.amountInPaise, data.currency)}`,
  ];

  return lines.join("\n");
}
