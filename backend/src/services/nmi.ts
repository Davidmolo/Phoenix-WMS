import { env } from "../config/env";

export function nmiReady() {
  return Boolean(env.nmiSecurityKey && env.nmiTokenizationKey);
}

function parseTransactBody(text: string) {
  const params = new URLSearchParams(text.replace(/^\?/, "").replace(/\n/g, "&"));
  return {
    response: params.get("response"),
    responsetext: params.get("responsetext"),
    transactionid: params.get("transactionid"),
    id: params.get("id"),
  };
}

async function chargeTransact(amount: number, paymentToken: string) {
  const url =
    env.nmiChargeUrl ||
    "https://uscardsolutions.transactiongateway.com/api/transact.php";
  const body = new URLSearchParams({
    type: "sale",
    security_key: env.nmiSecurityKey,
    payment_token: paymentToken,
    amount: amount.toFixed(2),
  });
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const text = await response.text();
  const data = parseTransactBody(text);
  const ok = String(data.response) === "1";
  if (!response.ok || !ok) {
    throw new Error(data.responsetext || "The payment was declined");
  }
  return {
    transactionId: String(data.transactionid || data.id || ""),
    amount,
  };
}

async function chargeV5(amount: number, paymentToken: string) {
  const response = await fetch(`${env.nmiApiBase.replace(/\/$/, "")}/payments/sale`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: env.nmiSecurityKey,
    },
    body: JSON.stringify({
      amount: amount.toFixed(2),
      payment_details: { payment_token: paymentToken },
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    response?: string;
    responsetext?: string;
    response_text?: string;
    message?: string;
    id?: string;
    transactionid?: string;
  };
  const ok = String(data.response) === "1";
  if (!response.ok || !ok) {
    throw new Error(data.message || data.response_text || data.responsetext || "The payment was declined");
  }
  return {
    transactionId: String(data.id || data.transactionid || ""),
    amount,
  };
}

/** Charge a one-time Payment Component token. Amount is dollars. */
export async function chargePaymentToken(amount: number, paymentToken: string) {
  if (!env.nmiSecurityKey) {
    throw new Error("NMI is not configured");
  }
  const dollars = Math.round(amount * 100) / 100;
  if (!Number.isFinite(dollars) || dollars < 1) {
    throw new Error("Amount must be at least $1.00. A sandbox charge under $1.00 is declined on purpose.");
  }
  if (env.nmiChargeUrl) {
    return chargeTransact(dollars, paymentToken);
  }
  return chargeV5(dollars, paymentToken);
}

export function nmiSandboxUi() {
  if (env.nmiChargeUrl) return false;
  return env.nmiApiBase.includes("sandbox");
}