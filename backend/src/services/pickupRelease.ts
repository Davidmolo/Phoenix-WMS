import { env } from "../config/env";

function norm(s: string | null | undefined) {
  return String(s || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function releaseStaffAllowed(email: string | undefined | null) {
  const list = env.releaseStaffEmails;
  if (!list.length) return true;
  const e = String(email || "").trim().toLowerCase();
  return Boolean(e && list.includes(e));
}

export type PickupAuth = {
  mcNumber?: string;
  driverName?: string;
  truckNumber?: string;
  trailerNumber?: string;
  pickupNumber?: string;
  driverIdLast4?: string;
};

export function pickupAuthFilled(row: PickupAuth | null | undefined) {
  if (!row) return false;
  return Boolean(
    norm(row.mcNumber) ||
      norm(row.driverName) ||
      norm(row.truckNumber) ||
      norm(row.trailerNumber) ||
      norm(row.pickupNumber)
  );
}

export function validatePickupMatch(
  approved: PickupAuth,
  actual: {
    scac?: string;
    carrier?: string;
    trailerNumber?: string;
    driverName?: string;
    driverIdLast4?: string;
    truckNumber?: string;
    pickupNumber?: string;
  }
): { ok: true } | { ok: false; error: string; code: string } {
  const checks: Array<{ label: string; a: string; b: string }> = [];
  if (norm(approved.mcNumber)) {
    checks.push({ label: "MC / SCAC", a: norm(approved.mcNumber), b: norm(actual.scac) || norm(actual.carrier) });
  }
  if (norm(approved.trailerNumber)) {
    checks.push({
      label: "Trailer",
      a: norm(approved.trailerNumber),
      b: norm(actual.trailerNumber),
    });
  }
  if (norm(approved.truckNumber)) {
    checks.push({ label: "Truck", a: norm(approved.truckNumber), b: norm(actual.truckNumber) });
  }
  if (norm(approved.driverName)) {
    checks.push({ label: "Driver name", a: norm(approved.driverName), b: norm(actual.driverName) });
  }
  if (norm(approved.pickupNumber)) {
    checks.push({
      label: "Pickup #",
      a: norm(approved.pickupNumber),
      b: norm(actual.pickupNumber),
    });
  }
  if (norm(approved.driverIdLast4)) {
    checks.push({
      label: "Driver ID (last 4)",
      a: norm(approved.driverIdLast4),
      b: norm(actual.driverIdLast4),
    });
  }
  for (const c of checks) {
    if (!c.b || c.a !== c.b) {
      return {
        ok: false,
        code: "PICKUP_MISMATCH",
        error: `Approved ${c.label} does not match release details. Call the customer on file before shipping.`,
      };
    }
  }
  return { ok: true };
}

export function detectPickupChange(
  before: PickupAuth | null | undefined,
  after: PickupAuth
) {
  if (!pickupAuthFilled(before)) return false;
  const fields: (keyof PickupAuth)[] = [
    "mcNumber",
    "driverName",
    "truckNumber",
    "trailerNumber",
    "pickupNumber",
    "driverIdLast4",
  ];
  for (const f of fields) {
    if (norm(before?.[f]) && norm(before?.[f]) !== norm(after[f])) return true;
  }
  return false;
}