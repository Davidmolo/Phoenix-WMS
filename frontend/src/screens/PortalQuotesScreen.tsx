"use client";

import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  DataTable,
  Modal,
  PageHeader,
  type Column,
} from "@/components/ui";
import { api, apiFetchHtml } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, invalidateApiCache } from "@/hooks/useApiQuery";
import { dateLabel, money } from "@/lib/format";
import { listQuery, paginationFrom, type PaginationMeta } from "@/lib/pagination";
import { openHtmlForPrint } from "@/lib/print";
import type { Quote } from "@/types";

export default function PortalQuotesScreen() {
  const { token } = useAuth();
  const [page, setPage] = useState(1);
  const path = useMemo(() => listQuery("/quotes", { page }), [page]);
  const { data, error, loading, reload } = useApiQuery<{ quotes: Quote[] } & PaginationMeta>(path);
  const [openQuote, setOpenQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function run(quote: Quote, action: "accept" | "decline" | "print") {
    if (!token) return;
    setErr("");
    setMsg("");
    try {
      if (action === "print") {
        openHtmlForPrint(await apiFetchHtml(`/quotes/${quote._id}/document`, token));
        return;
      }
      const result = await api<{ quote: Quote }>(`/quotes/${quote._id}/${action}`, {
        method: "POST",
        token,
        body: JSON.stringify({}),
      });
      setMsg(
        action === "accept"
          ? `${result.quote.number} accepted. Phoenix will schedule the job.`
          : `${result.quote.number} declined`
      );
      setOpenQuote(result.quote);
      invalidateApiCache("/quotes");
      await reload();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not update estimate");
    }
  }

  const columns: Column<Quote>[] = [
    { key: "number", header: "Estimate", render: (quote) => <span className="font-semibold text-navy">{quote.number}</span> },
    {
      key: "status",
      header: "Status",
      render: (quote) => (
        <Badge tone={quote.status === "accepted" ? "success" : quote.status === "declined" ? "danger" : "accent"}>
          {quote.status}
        </Badge>
      ),
    },
    { key: "total", header: "Total", render: (quote) => money(quote.total) },
    { key: "date", header: "Created", render: (quote) => dateLabel(quote.createdAt) },
  ];

  return (
    <>
      <PageHeader
        title="Estimates"
        icon={<ClipboardList className="h-5 w-5" />}
        description="Review Phoenix estimates and accept or decline them here."
      />
      <Alert>{error || err}</Alert>
      {msg ? <Alert tone="info">{msg}</Alert> : null}
      <DataTable
        columns={columns}
        rows={data?.quotes ?? []}
        rowKey={(quote) => quote._id}
        loading={loading}
        emptyTitle="No estimates yet"
        pagination={paginationFrom(data)}
        onPageChange={setPage}
        onRowClick={setOpenQuote}
      />
      <Modal
        open={Boolean(openQuote)}
        onClose={() => setOpenQuote(null)}
        title={openQuote ? openQuote.number : "Estimate"}
        size="lg"
      >
        {openQuote ? (
          <div className="space-y-3 text-sm">
            <p className="m-0">
              <Badge tone={openQuote.status === "accepted" ? "success" : openQuote.status === "declined" ? "danger" : "accent"}>
                {openQuote.status}
              </Badge>{" "}
              <span className="font-semibold text-navy">{money(openQuote.total)}</span>
            </p>
            {openQuote.lines.map((line, index) => (
              <p key={`${line.rateKey}-${index}`} className="m-0">
                {line.pallets ? `${line.description} = ${money(line.amount)}` : `${line.description} × ${line.qty} = ${money(line.amount)}`}
              </p>
            ))}
            {openQuote.notes ? <p className="m-0 text-muted">{openQuote.notes}</p> : null}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button size="sm" variant="secondary" onClick={() => run(openQuote, "print")}>
                Print / PDF
              </Button>
              {openQuote.status === "sent" ? (
                <>
                  <Button size="sm" onClick={() => run(openQuote, "accept")}>
                    Accept
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => run(openQuote, "decline")}>
                    Decline
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
