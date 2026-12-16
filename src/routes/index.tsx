import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Gift,
  QrCode as QrIcon,
  ScanLine,
  Store,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { formatSzt } from "@/lib/suzhi-data";
import { useAuth } from "@/hooks/use-auth";
import { fetchApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Suzhi Pay — Your SUZHI Wallet" },
      {
        name: "description",
        content:
          "Check your Suzhi Token balance, scan and pay, send or request SUZHI across the Suzhi Ecosystem.",
      },
      { property: "og:title", content: "Suzhi Pay — Your SUZHI Wallet" },
      {
        property: "og:description",
        content: "Balance, Scan & Pay, My QR and instant SUZHI transfers in one wallet.",
      },
    ],
  }),
  component: Home,
});

const actions = [
  { to: "/scan", label: "Scan & Pay", icon: ScanLine },
  { to: "/send", label: "Send", icon: ArrowUpRight },
  { to: "/qr", label: "Receive", icon: ArrowDownLeft },
  { to: "/merchant", label: "Merchant", icon: Store },
] as const;

function Home() {
  const { user, token, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const {
    data: balanceData,
    isLoading: balanceLoading,
    isError: balanceError,
  } = useQuery({
    queryKey: ["wallet-balance", user?.suzhi_id],
    queryFn: () => fetchApi("/wallet/balance"),
    enabled: !!token,
    refetchOnMount: "always",
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ["wallet-history"],
    queryFn: () => fetchApi("/wallet/history"),
    enabled: !!token,
  });

  if (authLoading || balanceLoading || historyLoading) {
    return (
      <div className="flex h-full min-h-screen items-center justify-center text-suzhi-300">
        Loading wallet...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between px-5 pt-7">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary font-display text-base font-semibold text-primary">
            AM
          </span>
          <div>
            <p className="text-xs text-muted-foreground">Good morning</p>
            <p className="font-display text-base font-semibold">{user?.name}</p>
          </div>
        </div>
        <Link
          to="/profile"
          className="relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent" />
        </Link>
      </header>

      <section className="px-5">
        <div className="jade-panel relative overflow-hidden rounded-3xl border border-border/60 p-5">
          <div className="absolute -right-10 -top-14 size-44 rounded-full bg-primary/15 blur-2xl" />
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Suzhi Wallet balance
            </p>
            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent">
              TESTNET
            </span>
          </div>
          <p className="mt-2 font-display text-4xl font-semibold">
            {balanceError ? (
              <span className="text-base text-destructive">Unable to load balance</span>
            ) : (
              <>
                {formatSzt(Number(balanceData?.balance ?? 0))}
                <span className="ml-2 align-super text-base gold-text">SUZHI</span>
              </>
            )}
          </p>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(user?.suzhi_id);
              toast.success("Suzhi ID copied");
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {user?.suzhi_id}
            <Copy className="size-3.5" />
          </button>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-2 px-5">
        {actions.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-card px-2 py-4 text-center text-[11px] font-medium transition-colors hover:border-primary/50"
          >
            <Icon className="size-5 text-primary" />
            {label}
          </Link>
        ))}
      </section>

      <section className="px-5">
        <div className="flex items-center justify-between rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <Gift className="size-5 text-accent" />
            <div>
              <p className="text-sm font-semibold">{0} reward points</p>
              <p className="text-xs text-muted-foreground">Redeemable across Suzhi services</p>
            </div>
          </div>
          <Link to="/qr" className="text-xs font-semibold text-accent">
            View
          </Link>
        </div>
      </section>

      <section className="px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Recent activity</h2>
          <Link to="/history" className="text-xs font-medium text-primary">
            See all
          </Link>
        </div>
        <ul className="space-y-2">
          {(historyData?.transactions || []).length === 0 ? (
            <li className="rounded-2xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
              No transactions yet.
            </li>
          ) : (
            (historyData?.transactions || []).slice(0, 4).map((tx) => (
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
                  <p className="text-xs text-muted-foreground">
                    {tx.category} · {tx.time}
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
            ))
          )}
        </ul>
      </section>

      <p className="px-5 pb-2 text-center text-[11px] leading-relaxed text-muted-foreground">
        Settled on Sui in seconds. Closed-loop ecosystem payments — no INR, no UPI, no trading.
      </p>
    </div>
  );
}
