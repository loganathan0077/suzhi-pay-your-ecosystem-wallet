import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode } from "@/components/suzhi/QrCode";
import { formatSzt } from "@/lib/suzhi-data";
// TODO: Fetch merchant dashboard data from backend
const merchant = {
  name: "Suzhi Market · Anna Nagar",
  suzhiId: "SZ-20000117",
  todaySales: 0,
  todayCount: 0,
  settlement: 0,
  refunds: 0,
  hourly: [],
  recent: [],
};

export const Route = createFileRoute("/merchant")({
  head: () => ({
    meta: [
      { title: "Merchant Wallet — Suzhi Pay" },
      {
        name: "description",
        content: "Static and dynamic QR, daily sales, settlements and refunds for Suzhi businesses.",
      },
      { property: "og:title", content: "Merchant Wallet — Suzhi Pay" },
      { property: "og:description", content: "Accept SUZHI and track sales in real time." },
    ],
  }),
  component: MerchantPage,
});

function MerchantPage() {
  const [dynamicAmount, setDynamicAmount] = useState("");
  const max = Math.max(...merchant.hourly.map((h) => h.value));

  return (
    <div className="space-y-6 px-5 pt-7">
      <header>
        <h1 className="font-display text-2xl font-semibold">Merchant wallet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {merchant.name} · {merchant.suzhiId}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Today's sales" value={`${formatSzt(merchant.todaySales)} SUZHI`} highlight />
        <Stat label="Payments" value={String(merchant.todayCount)} />
        <Stat label="Settled" value={`${formatSzt(merchant.settlement)} SUZHI`} />
        <Stat label="Refunds" value={`${formatSzt(merchant.refunds)} SUZHI`} />
      </div>

      <section className="rounded-3xl border border-border/60 bg-card p-5">
        <h2 className="font-display text-base font-semibold">Sales today</h2>
        <div className="mt-4 flex h-32 items-end gap-2">
          {merchant.hourly.map((h) => (
            <div key={h.hour} className="flex flex-1 flex-col items-center gap-2">
              <div
                className="w-full rounded-t-lg bg-primary/70"
                style={{ height: `${(h.value / max) * 100}%` }}
              />
              <span className="text-[10px] text-muted-foreground">{h.hour}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="jade-panel rounded-3xl border border-border/60 p-5 text-center">
        <h2 className="font-display text-base font-semibold">Dynamic QR</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Set a bill amount, show the code, get paid.
        </p>
        <div className="mx-auto mt-4 w-fit rounded-3xl bg-card p-4 text-foreground">
          <QrCode value={`${merchant.suzhiId}:${dynamicAmount || "static"}`} size={168} />
        </div>
        <input
          inputMode="decimal"
          value={dynamicAmount}
          onChange={(e) => setDynamicAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="Bill amount in SUZHI"
          className="mt-4 w-full rounded-2xl border border-border bg-background/50 px-4 py-3 text-center text-sm outline-none focus:border-primary"
        />
      </section>

      <section>
        <h2 className="mb-3 font-display text-base font-semibold">Recent receipts</h2>
        <ul className="space-y-2">
          {merchant.recent.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between rounded-2xl border border-border/60 bg-card px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold">{r.name}</p>
                <p className="text-xs text-muted-foreground">
                  {r.id} · {r.time}
                </p>
              </div>
              <p className="text-sm font-semibold text-primary">+{formatSzt(r.amount)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        highlight ? "border-primary/40 bg-primary/10" : "border-border/60 bg-card"
      }`}
    >
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold">{value}</p>
    </div>
  );
}