import { Accessorial } from "../models/Accessorial";
import type { InvoiceDoc } from "../models/Invoice";
import { Invoice } from "../models/Invoice";
import { updateInvoiceInQuickBooks } from "./quickbooks";

const LATE_RATE = 0.015;
const LATE_MIN = 25;
const RETURNED_FEE = 35;

function money(n: number) {
  return Math.round(n * 100) / 100;
}

function phoenixDayKey(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix" }).format(d);
}

function phoenixMonthKey(d = new Date()) {
  const day = phoenixDayKey(d);
  return day.slice(0, 7);
}

function owed(row: { balanceDue?: number | null; total?: number | null }) {
  if (row.balanceDue == null) return Number(row.total) || 0;
  return Number(row.balanceDue) || 0;
}

/** Due date before today (Phoenix) or explicit past_due status — never draft/paid/void. */
export function invoiceIsPastDue(
  row: Pick<InvoiceDoc, "status" | "dueDate" | "balanceDue" | "total">
) {
  const status = String(row.status || "");
  if (status === "draft" || status === "paid" || status === "void") return false;
  if (!(owed(row) > 0)) return false;
  if (status === "past_due") return true;
  if (!row.dueDate) return false;
  const dueKey = phoenixDayKey(new Date(row.dueDate));
  return dueKey < phoenixDayKey();
}

async function feeExists(companyId: string, customerId: string, description: string) {
  return Boolean(
    await Accessorial.findOne({ companyId, customerId, description }).select("_id").lean()
  );
}

async function postFee(opts: {
  invoice: InvoiceDoc;
  amount: number;
  description: string;
  attachToInvoice: boolean;
}) {
  const acc = await Accessorial.create({
    companyId: opts.invoice.companyId,
    customerId: opts.invoice.customerId,
    type: "accessorial",
    description: opts.description,
    amount: opts.amount,
    date: new Date(),
    invoiceId: opts.attachToInvoice ? opts.invoice._id : null,
  });

  if (!opts.attachToInvoice) return acc;

  const invoice = await Invoice.findById(opts.invoice._id);
  if (!invoice) return acc;

  invoice.lines.push({
    description: opts.description,
    qty: 1,
    unitAmount: opts.amount,
    amount: opts.amount,
    type: "accessorial",
    palletId: null,
    shipmentId: null,
  });
  const lineSum = money(invoice.lines.reduce((s, l) => s + Number(l.amount || 0), 0));
  invoice.subtotal = lineSum;
  invoice.total = lineSum;
  const prevBalance = owed(invoice);
  invoice.balanceDue = money(prevBalance + opts.amount);
  if (invoice.status !== "paid" && invoice.status !== "void") {
    invoice.status = invoiceIsPastDue(invoice) ? "past_due" : invoice.status;
  }
  await invoice.save();
  acc.invoiceId = invoice._id;
  await acc.save();

  void updateInvoiceInQuickBooks(String(invoice._id)).catch((err) => {
    console.error("[late-fees] quickbooks", err instanceof Error ? err.message : err);
  });
  return acc;
}

/** 1.5%/month on balance owed, $25 minimum — once per invoice per Phoenix calendar month. */
export async function maybeApplyPastDueLateFee(invoiceId: string) {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice || !invoiceIsPastDue(invoice)) return;

  const monthKey = phoenixMonthKey();
  const description = `Late fee (1.5%/mo, $25 min) — ${invoice.number} — ${monthKey}`;
  const companyId = String(invoice.companyId);
  const customerId = String(invoice.customerId);
  if (await feeExists(companyId, customerId, description)) return;

  const base = owed(invoice);
  const amount = Math.max(LATE_MIN, money(base * LATE_RATE));
  const attachToInvoice = Boolean(invoice.wmsJobKey);
  await postFee({ invoice, amount, description, attachToInvoice });
}

/** $35 when a paid invoice shows an open balance again (returned / reversed payment). */
export async function maybeApplyReturnedPaymentFee(
  invoiceId: string,
  balanceBefore: number | null | undefined,
  statusBefore: string | undefined,
  totalBefore?: number | null
) {
  if (statusBefore !== "paid") return;
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) return;
  const totalNow = Number(invoice.total) || 0;
  const totalWas = totalBefore == null ? totalNow : Number(totalBefore) || 0;
  /** QB invoice edits that add lines are not returned payments. */
  if (Math.abs(totalNow - totalWas) > 0.01) return;
  const after = owed(invoice);
  const before = balanceBefore == null ? 0 : Number(balanceBefore) || 0;
  if (!(after > 0.01) || before > 0.01) return;

  const dayKey = phoenixDayKey();
  const description = `Returned payment fee — ${invoice.number} — ${dayKey}`;
  const companyId = String(invoice.companyId);
  const customerId = String(invoice.customerId);
  if (await feeExists(companyId, customerId, description)) return;

  const attachToInvoice = Boolean(invoice.wmsJobKey);
  await postFee({ invoice, amount: RETURNED_FEE, description, attachToInvoice });
}

export async function afterInvoiceArChange(
  invoiceId: string,
  ctx: { balanceBefore?: number | null; statusBefore?: string; totalBefore?: number | null }
) {
  await maybeApplyReturnedPaymentFee(
    invoiceId,
    ctx.balanceBefore,
    ctx.statusBefore,
    ctx.totalBefore
  );
  await maybeApplyPastDueLateFee(invoiceId);
}

/** Catch overdue invoices that aged into a new month without a QB webhook. */
export async function sweepPastDueLateFees(companyId: string) {
  const rows = await Invoice.find({
    companyId,
    status: { $in: ["past_due", "sent", "unpaid"] },
  })
    .select("_id")
    .limit(500)
    .lean();
  for (const row of rows) {
    await maybeApplyPastDueLateFee(String(row._id));
  }
}