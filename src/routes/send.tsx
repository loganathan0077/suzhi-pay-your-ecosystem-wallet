import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Delete, Fingerprint, ShieldCheck } from "lucide-react";
import { formatSzt } from "@/lib/suzhi-data";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/send")({
  validateSearch: (search: Record<string, unknown>) => ({
    to: typeof search.to === "string" ? search.to : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Send SUZHI — Suzhi Pay" },
      {
        name: "description",
        content:
          "Send Suzhi Token to any Suzhi ID with biometric confirmation and instant settlement.",
      },
      { property: "og:title", content: "Send SUZHI — Suzhi Pay" },
      { property: "og:description", content: "Pick a contact, enter an amount, confirm. Done." },
    ],
  }),
  component: SendPage,
});

type Step = "amount" | "confirm" | "done";

function SendPage() {
  const { user } = useAuth();
  const { data: balanceData, isLoading: balanceLoading } = useQuery({
    queryKey: ["wallet-balance"],
    queryFn: () => fetchApi("/wallet/balance"),
    enabled: !!user,
  });
  const currentUser = { balance: Number(balanceData?.balance || 0) };
  const { to } = Route.useSearch();
  const navigate = useNavigate();
  const [recipientWallet, setRecipientWallet] = useState(to || "");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>("amount");
  const [transferring, setTransferring] = useState(false);
  const [txDigest, setTxDigest] = useState("");

  const value = Number(amount || 0);
  // Basic Sui address length check
  const isValidAddress = recipientWallet.length === 66 && recipientWallet.startsWith("0x");
  const valid = value > 0 && value <= currentUser.balance && isValidAddress;

  const press = (key: string) => {
    if (key === "del") return setAmount((a) => a.slice(0, -1));
    if (key === "." && amount.includes(".")) return;
    setAmount((a) => (a === "0" ? key : a + key));
  };

  if (step === "done") {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <span className="glow-ring flex size-20 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 className="size-10" />
        </span>
        <h1 className="mt-6 font-display text-2xl font-semibold">Payment successful</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {formatSzt(value)} SUZHI sent successfully
        </p>
        <div className="mt-6 w-full rounded-2xl border border-border/60 bg-card p-4 text-left text-sm">
          <Row
            label="To"
            value={`${recipientWallet.slice(0, 10)}...${recipientWallet.slice(-6)}`}
          />
          <Row label="Amount" value={`${formatSzt(value)} SUZHI`} />
          <Row label="Network fee" value="Covered by Suzhi" />
          <Row label="Digest" value={`${txDigest.slice(0, 8)}...`} />
          <Row label="Settled in" value="~1 second" />
        </div>
        <button
          onClick={() => navigate({ to: "/" })}
          className="glow-ring mt-6 w-full rounded-2xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground"
        >
          Back to wallet
        </button>
      </div>
    );
  }

  if (step === "confirm") {
    const handleTransfer = async () => {
      setTransferring(true);
      try {
        const res = await fetchApi("/wallet/transfer", {
          method: "POST",
          body: JSON.stringify({ toAddress: recipientWallet, amount: value }),
        });
        setTxDigest(res.digest);
        setStep("done");
      } catch (err: any) {
        toast.error(err.message || "Transfer failed");
      } finally {
        setTransferring(false);
      }
    };

    return (
      <div className="space-y-6 px-5 pt-7">
        <h1 className="font-display text-2xl font-semibold">Confirm payment</h1>
        <div className="jade-panel rounded-3xl border border-border/60 p-6 text-center">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Paying</p>
          <p className="mt-2 font-display text-xs font-semibold break-all text-primary">
            {recipientWallet}
          </p>
          <p className="mt-5 font-display text-4xl font-semibold">
            {formatSzt(value)} <span className="text-lg gold-text">SUZHI</span>
          </p>
          {note ? <p className="mt-2 text-sm text-muted-foreground">“{note}”</p> : null}
        </div>
        <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" /> Signed securely · settled on Sui
        </p>
        <button
          disabled={transferring}
          onClick={handleTransfer}
          className="glow-ring flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {transferring ? (
            "Processing..."
          ) : (
            <>
              <Fingerprint className="size-5" /> Tap to confirm
            </>
          )}
        </button>
        <button
          onClick={() => setStep("amount")}
          className="w-full rounded-2xl border border-border bg-card py-3 text-sm font-medium text-muted-foreground"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-5 pt-7">
      <h1 className="font-display text-2xl font-semibold">Send SUZHI</h1>

      <div className="px-5">
        <label className="block text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
          Recipient Wallet Address
        </label>
        <input
          value={recipientWallet}
          onChange={(e) => setRecipientWallet(e.target.value)}
          placeholder="0x..."
          className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm font-mono outline-none focus:border-primary mb-5"
        />
      </div>

      <div className="rounded-3xl border border-border/60 bg-card p-6 text-center">
        <p className="text-xs text-muted-foreground">Amount to send</p>
        <p className="mt-3 font-display text-4xl font-semibold">
          {amount || "0"} <span className="text-lg gold-text">SUZHI</span>
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Balance {formatSzt(currentUser.balance)} SUZHI
        </p>
      </div>

      <input
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 60))}
        placeholder="Add a note (optional)"
        className="w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-primary"
      />

      <div className="grid grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"].map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className="flex h-14 items-center justify-center rounded-2xl border border-border/60 bg-card font-display text-xl font-semibold transition-colors active:bg-secondary"
          >
            {k === "del" ? <Delete className="size-5 text-muted-foreground" /> : k}
          </button>
        ))}
      </div>

      <button
        disabled={!valid}
        onClick={() => setStep("confirm")}
        className="glow-ring w-full rounded-2xl bg-primary py-4 text-sm font-semibold text-primary-foreground disabled:opacity-40 disabled:shadow-none"
      >
        Continue
      </button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/50 py-2 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-right text-xs font-medium">{value}</span>
    </div>
  );
}
