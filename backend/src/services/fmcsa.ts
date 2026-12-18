import { env } from "../config/env";

export async function fmcsaForMc(raw: string | null | undefined) {
  const digits = normalizeMcNumber(raw);
  if (!digits) return null;
  return checkFmcsaMcActive(digits);
}

export function normalizeMcNumber(raw: string | null | undefined) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 2 ? digits : "";
}

export function pickMcFromShipFields(opts: {
  scac?: string;
  carrier?: string;
  pickupMc?: string;
}) {
  return (
    normalizeMcNumber(opts.scac) ||
    normalizeMcNumber(opts.pickupMc) ||
    normalizeMcNumber(opts.carrier)
  );
}

type FmcsaResult =
  | { ok: true; legalName?: string; dotNumber?: string }
  | { ok: false; reason: string; code: "FMCSA_NOT_CONFIGURED" | "FMCSA_NOT_FOUND" | "FMCSA_INACTIVE" };

/** FMCSA QCMobile — MC docket lookup. Requires free webKey from FMCSA. */
export async function checkFmcsaMcActive(mcDigits: string): Promise<FmcsaResult> {
  const key = env.fmcsaWebKey;
  if (!key) {
    return {
      ok: false,
      code: "FMCSA_NOT_CONFIGURED",
      reason: "FMCSA lookup is not configured on the server (FMCSA_WEB_KEY).",
    };
  }
  const url = `https://mobile.fmcsa.dot.gov/qc/services/carriers/docket-number/MC${mcDigits}?webKey=${encodeURIComponent(key)}`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    return {
      ok: false,
      code: "FMCSA_NOT_FOUND",
      reason: `FMCSA lookup failed (${response.status}) for MC ${mcDigits}.`,
    };
  }
  const data = (await response.json()) as {
    content?: Array<{
      carrier?: {
        legalName?: string;
        dotNumber?: string;
        allowedToOperate?: string;
        outOfService?: string;
        commonAuthorityStatus?: string;
        contractAuthorityStatus?: string;
        brokerAuthorityStatus?: string;
      };
    }>;
  };
  const carrier = data.content?.[0]?.carrier;
  if (!carrier) {
    return {
      ok: false,
      code: "FMCSA_NOT_FOUND",
      reason: `MC ${mcDigits} was not found in FMCSA.`,
    };
  }
  const oos = String(carrier.outOfService || "").toUpperCase() === "Y";
  const allowed = String(carrier.allowedToOperate || "").toUpperCase() === "Y";
  const commonActive = String(carrier.commonAuthorityStatus || "").toUpperCase() === "A";
  const contractActive = String(carrier.contractAuthorityStatus || "").toUpperCase() === "A";
  if (oos || (!allowed && !commonActive && !contractActive)) {
    return {
      ok: false,
      code: "FMCSA_INACTIVE",
      reason: `Carrier MC ${mcDigits} (${carrier.legalName || "unknown"}) does not have active operating authority in FMCSA.`,
    };
  }
  return {
    ok: true,
    legalName: carrier.legalName,
    dotNumber: carrier.dotNumber ? String(carrier.dotNumber) : undefined,
  };
}