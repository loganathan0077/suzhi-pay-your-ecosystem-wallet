import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Search } from "lucide-react";
import { formatSzt } from "@/lib/suzhi-data";
import { fetchApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Transaction History — Suzhi Pay" },
      {
        name: "description",
        content: "Every SUZHI payment, salary, refund and donation across the Suzhi Ecosystem.",
      },
      { property: "og:title", content: "Transaction History — Suzhi Pay" },
      { property: "og:description", content: "Search and filter your SUZHI wallet activity." },
    ],
  }),
  component: HistoryPage,
});

const filters = ["All", "Sent", "Received"] as const;

function HistoryPage() {
  const {
    data: historyData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["wallet-history"],
    queryFn: () => fetchApi("/wallet/history"),
  });
  const transactions = historyData?.transactions || [];
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [query, setQuery] = useState("");

  if (isLoading) return <div className="p-4 text-center text-suzhi-300">Loading history...</div>;
  if (isError) return <div className="p-4 text-center text-red-500">Failed to load history.</div>;

  const list = transactions.filter((tx) => {
    const matchFilter =
      filter === "All" ||
      (filter === "Sent" && tx.direction === "out") ||
      (filter === "Received" && tx.direction === "in");
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      tx.name.toLowerCase().includes(q) ||
      tx.suzhiId.toLowerCase().includes(q) ||
      tx.category.toLowerCase().includes(q);
    return matchFilter && matchQuery;
  });

  const spent = transactions.filter((t) => t.direction === "out").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-5 px-5 pt-7">
      <h1 className="font-display text-2xl font-semibold">Transactions</h1>

      <div className="jade-panel rounded-3xl border border-border/60 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Spent this month
        </p>
        <p className="mt-1 font-display text-2xl font-semibold">
          {formatSzt(spent)} <span className="text-sm gold-text">SUZHI</span>
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, Suzhi ID or category"
          className="w-full rounded-2xl border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
        />
      </div>

      <div className="flex gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
              filter === f
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {list.map((tx) => (
          <li
            key={tx.id}
            className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3"
          >
            <span
              className={`flex size-10 items-center justify-center rounded-full ${
                tx.direction === "in"
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-foreground"
              }`}
            >
              {tx.direction === "in" ? (
                <ArrowDownLeft className="size-5" />
              ) : (
                <ArrowUpRight className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{tx.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {tx.note ?? tx.category} · {tx.time}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                {tx.id} · {tx.status}
              </p>
            </div>
            <p
              className={`text-sm font-semibold ${
                tx.direction === "in" ? "text-primary" : "text-foreground"
              }`}
            >
              {tx.direction === "in" ? "+" : "−"}
              {formatSzt(tx.amount)}
            </p>
          </li>
        ))}
        {list.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            {transactions.length === 0
              ? "No transactions yet."
              : "No transactions match your search."}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
