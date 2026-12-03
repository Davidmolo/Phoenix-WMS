"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { UserRound } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Field,
  Input,
  PageHeader,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, invalidateApiCache } from "@/hooks/useApiQuery";
import { useAppNav } from "@/lib/appNav";
import type { Customer } from "@/types";

type ProfileFields = {
  name: string;
  contact: string;
  email: string;
  phone: string;
};

function missingProfileFields(p: ProfileFields): Array<keyof ProfileFields> {
  const missing: Array<keyof ProfileFields> = [];
  if (!p.name.trim()) missing.push("name");
  if (!p.contact.trim()) missing.push("contact");
  if (!p.email.trim()) missing.push("email");
  if (!p.phone.trim()) missing.push("phone");
  return missing;
}

function labelForField(key: keyof ProfileFields) {
  switch (key) {
    case "name":
      return "company name";
    case "contact":
      return "contact name";
    case "email":
      return "email";
    case "phone":
      return "phone";
  }
}

/** Portal customer self-service profile (contact fields used for dock booking). */
export default function PortalProfileScreen() {
  const { token, user } = useAuth();
  const { navigate } = useAppNav();
  const customerPath = user?.customerId ? `/customers/${user.customerId}` : null;
  const {
    data: customerPayload,
    loading,
    reload,
  } = useApiQuery<{ customer: Customer }>(customerPath);
  const customer = customerPayload?.customer;

  const [draft, setDraft] = useState<ProfileFields>({
    name: "",
    contact: "",
    email: "",
    phone: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [achRouting, setAchRouting] = useState("");
  const [achAccount, setAchAccount] = useState("");
  const [achBusy, setAchBusy] = useState(false);
  const [achMsg, setAchMsg] = useState("");
  const [achErr, setAchErr] = useState("");

  useEffect(() => {
    if (!customer && !user) return;
    setDraft({
      name: customer?.name || "",
      contact: customer?.contact || "",
      email: customer?.email || user?.email || "",
      phone: customer?.phone || "",
    });
  }, [customer, user]);

  const saved = useMemo<ProfileFields>(
    () => ({
      name: (customer?.name || "").trim(),
      contact: (customer?.contact || "").trim(),
      email: (customer?.email || "").trim(),
      phone: (customer?.phone || "").trim(),
    }),
    [customer]
  );
  const missing = useMemo(() => missingProfileFields(saved), [saved]);
  const complete = missing.length === 0;

  async function onRequestAchChange(e: FormEvent) {
    e.preventDefault();
    if (!token || !user?.customerId) return;
    const routing = achRouting.trim().slice(-4);
    const account = achAccount.trim().slice(-4);
    if (!/^\d{4}$/.test(routing) || !/^\d{4}$/.test(account)) {
      setAchErr("Enter the last 4 digits of your new routing and account numbers.");
      return;
    }
    setAchBusy(true);
    setAchErr("");
    setAchMsg("");
    try {
      await api(`/customers/${user.customerId}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ achRoutingLast4: routing, achAccountLast4: account }),
      });
      invalidateApiCache(`/customers/${user.customerId}`);
      await reload();
      setAchMsg("ACH change requested — Phoenix will call to verify before it goes on file.");
      setAchRouting("");
      setAchAccount("");
    } catch (ex) {
      setAchErr(ex instanceof Error ? ex.message : "Could not submit ACH change");
    } finally {
      setAchBusy(false);
    }
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!token || !user?.customerId) return;
    const nextMissing = missingProfileFields(draft);
    if (nextMissing.length) {
      setErr(`Please fill in: ${nextMissing.map(labelForField).join(", ")}`);
      return;
    }
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`/customers/${user.customerId}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          name: draft.name.trim(),
          contact: draft.contact.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
        }),
      });
      invalidateApiCache(`/customers/${user.customerId}`);
      await reload();
      setMsg("Profile saved.");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not update profile");
    } finally {
      setBusy(false);
    }
  }

  if (!user?.customerId) {
    return (
      <div>
        <PageHeader
          title="Profile"
          icon={<UserRound className="h-5 w-5" />}
          description="Account contact details for dock booking."
        />
        <Alert tone="danger">
          This login is not linked to a customer account. Ask the dock office to connect your portal
          user.
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Profile"
        icon={<UserRound className="h-5 w-5" />}
        description="Keep company, contact, email, and phone up to date — required before booking a dock time."
      />

      {msg ? <Alert tone="success">{msg}</Alert> : null}
      {err ? <Alert tone="danger">{err}</Alert> : null}

      {!complete && customer ? (
        <Alert tone="info">
          Profile incomplete. Missing: <strong>{missing.map(labelForField).join(", ")}</strong>.
          Update these before you can submit a dock request.
        </Alert>
      ) : null}

      <Card>
        <CardBody>
          <CardTitle>Contact on file</CardTitle>
          {loading && !customer ? (
            <p className="mt-3 mb-0 text-sm text-muted">Loading profile…</p>
          ) : (
            <form onSubmit={onSave} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Company name" required>
                  <Input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Company on the BOL"
                  />
                </Field>
                <Field label="Contact name" required>
                  <Input
                    required
                    value={draft.contact}
                    onChange={(e) => setDraft((p) => ({ ...p, contact: e.target.value }))}
                    placeholder="Who the dock should call"
                  />
                </Field>
                <Field label="Email" required>
                  <Input
                    required
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                  />
                </Field>
                <Field label="Phone" required>
                  <Input
                    required
                    value={draft.phone}
                    onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="(623) 555-0100"
                  />
                </Field>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" loading={busy}>
                  Save profile
                </Button>
                {complete ? (
                  <Button type="button" variant="secondary" onClick={() => navigate("/bookings")}>
                    Book a dock time
                  </Button>
                ) : null}
              </div>
            </form>
          )}
        </CardBody>
      </Card>

      <Card className="mt-5">
        <CardBody>
          <CardTitle>ACH bank change</CardTitle>
          <p className="mt-1 mb-3 text-xs text-muted">
            Submit last-4 of the new routing and account only. Phoenix will phone your contact on file
            before updating billing.
          </p>
          {achErr ? <Alert tone="danger">{achErr}</Alert> : null}
          {achMsg ? <Alert tone="success">{achMsg}</Alert> : null}
          {customer?.achChangePending ? (
            <Alert tone="info" className="mb-3">
              {customer.achChangeNote || "A bank change is pending Phoenix verification."}
            </Alert>
          ) : null}
          {(customer?.achRoutingLast4 || customer?.achAccountLast4) && !customer?.achChangePending ? (
            <p className="m-0 mb-3 text-sm text-muted">
              On file: routing ···{customer.achRoutingLast4 || "—"} · account ···
              {customer.achAccountLast4 || "—"}
            </p>
          ) : null}
          <form onSubmit={onRequestAchChange} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="New routing (last 4)" required>
                <Input
                  required
                  value={achRouting}
                  onChange={(e) => setAchRouting(e.target.value.replace(/\D/g, "").slice(-4))}
                  maxLength={4}
                  placeholder="1234"
                />
              </Field>
              <Field label="New account (last 4)" required>
                <Input
                  required
                  value={achAccount}
                  onChange={(e) => setAchAccount(e.target.value.replace(/\D/g, "").slice(-4))}
                  maxLength={4}
                  placeholder="5678"
                />
              </Field>
            </div>
            <Button type="submit" variant="secondary" loading={achBusy}>
              Request ACH update
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
