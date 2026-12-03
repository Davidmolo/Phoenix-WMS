/**
 * Stage one stored pallet on Shahmeer's test customer for Cesar override testing.
 * Uses production API + staff login (same DB as local .env when pointed at Atlas).
 */
const API = process.env.WMS_API_BASE || "https://wms.phoenixcrossdocks.com/api";
const LOGIN_EMAIL = process.env.STAGE_LOGIN_EMAIL || "admin@phoenixcrossdock.com";
const LOGIN_PASSWORD = process.env.STAGE_LOGIN_PASSWORD || "ChangeMe123!";
const CUSTOMER_QUERY = process.env.STAGE_CUSTOMER_NAME || "shahmeer";

async function api(
  method: string,
  path: string,
  body: unknown,
  token?: string
): Promise<{ status: number; json: Record<string, unknown> }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json };
}

async function main() {
  const login = await api("POST", "/auth/login", { email: LOGIN_EMAIL, password: LOGIN_PASSWORD });
  if (login.status !== 200 || !login.json.token) {
    throw new Error(`Login failed (${login.status}): ${JSON.stringify(login.json)}`);
  }
  const token = String(login.json.token);

  const custRes = await api("GET", "/customers", null, token);
  const customers = (custRes.json.customers as Array<{ _id: string; name: string }>) || [];
  const customer = customers.find((c) => c.name.toLowerCase().includes(CUSTOMER_QUERY.toLowerCase()));
  if (!customer) throw new Error(`No customer matching "${CUSTOMER_QUERY}"`);

  const whRes = await api("GET", "/warehouses", null, token);
  const wh = ((whRes.json.warehouses as Array<{ _id: string }>) || [])[0];
  if (!wh) throw new Error("No warehouse");

  const palletsRes = await api(
    "GET",
    `/pallets?customerId=${customer._id}&limit=50`,
    null,
    token
  );
  const existing = ((palletsRes.json.pallets as Array<{ status: string; externalId: string }>) ||
    []).filter((p) => ["received", "staged_for_store", "stored", "staged"].includes(p.status));
  if (existing.length) {
    console.log(`OK — ${customer.name} already has shippable pallet(s):`, existing.map((p) => p.externalId));
    return;
  }

  const receive = await api(
    "POST",
    "/shipments/receive",
    {
      warehouseId: wh._id,
      customerId: customer._id,
      palletCount: 1,
      description: "Cesar override test — staged by dev",
      ref: "OVERRIDE-TEST",
      jobName: "Hold override QA",
      locationMode: "next_available",
    },
    token
  );
  if (receive.status !== 200 && receive.status !== 201) {
    throw new Error(`Receive failed (${receive.status}): ${JSON.stringify(receive.json)}`);
  }
  const pallets = (receive.json.pallets as Array<{ externalId: string; status: string }>) || [];
  const pallet = pallets[0];
  if (!pallet) throw new Error("Receive returned no pallets");

  if (pallet.status === "staged_for_store") {
    const locCode = (receive.json as { locations?: Array<{ code: string }> }).locations?.[0]?.code;
    const locRes = await api(
      "GET",
      `/locations?warehouseId=${wh._id}&available=true`,
      null,
      token
    );
    const locs = (locRes.json.locations as Array<{ code: string }>) || [];
    const code = locCode || locs[0]?.code;
    if (!code) throw new Error("No location for store scan");
    const store = await api(
      "POST",
      "/pallets/store",
      { palletCode: pallet.externalId, locationCode: code },
      token
    );
    if (store.status !== 200) {
      throw new Error(`Store failed (${store.status}): ${JSON.stringify(store.json)}`);
    }
    console.log(`Stored ${pallet.externalId} at ${code}`);
  }

  console.log(`Ready — customer "${customer.name}", pallet ${pallet.externalId}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});