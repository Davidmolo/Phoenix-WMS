import { Invoice } from "../models/Invoice";

function owed(row: { balanceDue?: number | null; total?: number | null }) {
  if (row.balanceDue == null) return Number(row.total) || 0;
  return Number(row.balanceDue) || 0;
}

/** David #10 — flag open AR 30+ days (alert only, not disposal). */
export async function unpaidOver30Days(companyId: string) {
  const open = await Invoice.find({
    companyId,
    status: { $nin: ["paid", "void", "draft"] },
  })
    .select("customerId number status balanceDue total dueDate createdAt")
    .populate("customerId", "name")
    .lean();

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const rows = [];
  for (const inv of open) {
    if (!(owed(inv) > 0)) continue;
    const anchor = inv.dueDate ? new Date(inv.dueDate).getTime() : new Date(inv.createdAt).getTime();
    const ageDays = Math.floor((now - anchor) / dayMs);
    if (ageDays < 30) continue;
    const cust = inv.customerId as { _id?: unknown; name?: string } | null;
    rows.push({
      invoiceId: String(inv._id),
      number: inv.number,
      customerId: cust?._id ? String(cust._id) : "",
      customerName: cust?.name || "Customer",
      balanceDue: owed(inv),
      ageDays,
      status: inv.status,
    });
  }
  rows.sort((a, b) => b.ageDays - a.ageDays);
  return rows;
}