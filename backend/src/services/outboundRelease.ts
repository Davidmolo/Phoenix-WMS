import crypto from "crypto";
import type { ShipmentDoc } from "../models/Shipment";
import { Shipment } from "../models/Shipment";
import { Customer } from "../models/Customer";
import { holdOverrideAllowed } from "./creditHold";
import { sendOutboundReleaseCodeEmail } from "./mail";

export function generateReleaseCode() {
  return String(crypto.randomInt(100_000, 1_000_000));
}

export function resolveManagementOverride(opts: {
  override?: boolean;
  reason?: string;
  email?: string;
}) {
  if (opts.override !== true) return { ok: false as const, error: "" };
  const reason = String(opts.reason || "").trim();
  if (!reason) {
    return { ok: false as const, error: "A reason is required for this override." };
  }
  if (!holdOverrideAllowed(opts.email)) {
    return {
      ok: false as const,
      error: "Only authorized management can override this check.",
    };
  }
  return { ok: true as const, reason };
}

export function releaseCodeMatches(
  row: Pick<ShipmentDoc, "releaseCode" | "releaseCodeConsumedAt"> | null | undefined,
  code: string
) {
  if (!row?.releaseCode || row.releaseCodeConsumedAt) return false;
  return String(row.releaseCode).trim() === String(code || "").trim();
}

export function outboundNeedsReleaseCode(
  row: Pick<ShipmentDoc, "direction" | "status" | "releaseCode" | "releaseCodeConsumedAt"> | null
) {
  if (!row || row.direction !== "outbound") return false;
  return Boolean(row.releaseCode && !row.releaseCodeConsumedAt);
}

async function primaryCustomerEmail(customerId: string, companyId: string) {
  const customer = await Customer.findOne({ _id: customerId, companyId })
    .select("email contacts name")
    .lean();
  if (!customer) return null;
  const primary = (customer.contacts || []).find((c) => c.primary && c.email?.includes("@"));
  const to = String(primary?.email || customer.email || "").trim();
  if (!to.includes("@")) return null;
  return { to, name: primary?.name || customer.name || "Customer" };
}

/** Assign a fresh 6-digit release code on outbound expected; email customer contact. */
export async function issueOutboundReleaseCode(shipmentId: string) {
  const shipment = await Shipment.findById(shipmentId);
  if (!shipment || shipment.direction !== "outbound" || shipment.status !== "expected") {
    return null;
  }
  const code = generateReleaseCode();
  shipment.releaseCode = code;
  shipment.releaseCodeIssuedAt = new Date();
  shipment.releaseCodeConsumedAt = null;
  await shipment.save();

  const party = await primaryCustomerEmail(String(shipment.customerId), String(shipment.companyId));
  if (party) {
    void sendOutboundReleaseCodeEmail({
      to: party.to,
      name: party.name,
      code,
      poOrJob: shipment.poNumber || shipment.jobName || shipment.notes?.slice(0, 80) || "",
    }).catch((err) =>
      console.error("[release-code] email", err instanceof Error ? err.message : err)
    );
  }
  return shipment;
}

export async function regenerateOutboundReleaseCode(
  shipmentId: string,
  companyId: string
) {
  const shipment = await Shipment.findOne({
    _id: shipmentId,
    companyId,
    direction: "outbound",
    status: "expected",
  });
  if (!shipment) throw new Error("Outbound expected appointment not found");
  shipment.pickupChangeFlag = true;
  shipment.pickupChangeNote = "Release code regenerated — customer callback required before ship.";
  await shipment.save();
  return issueOutboundReleaseCode(String(shipment._id));
}

export async function consumeExpectedReleaseCode(expectedId: string | null | undefined) {
  if (!expectedId) return;
  await Shipment.findOneAndUpdate(
    {
      _id: expectedId,
      direction: "outbound",
      releaseCode: { $exists: true, $ne: "" },
      releaseCodeConsumedAt: null,
    },
    { releaseCodeConsumedAt: new Date() }
  );
}