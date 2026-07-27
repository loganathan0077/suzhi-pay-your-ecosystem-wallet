import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { QrCode } from "@/components/suzhi/QrCode";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/qr")({
  head: () => ({
    meta: [
      { title: "My QR — Suzhi Pay" },
      {
        name: "description",
        content: "Share your personal Suzhi QR code and Suzhi ID to receive SUZHI payments.",
      },
      { property: "og:title", content: "My QR — Suzhi Pay" },
      { property: "og:description", content: "Receive SUZHI with your personal Suzhi QR code." },
    ],
  }),
  component: MyQrPage,
});

function MyQrPage() {
  const { user } = useAuth();
  const currentUser = { suzhiId: user?.suzhi_id || 'SZ-00000000', name: user?.name || 'User' };
  const [amount, setAmount] = useState("");

  return (
    <div className="space-y-6">
      <header className="px-5 pt-7">
        <h1 className="font-display text-2xl font-semibold">My QR</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Anyone in the Suzhi Ecosystem can scan this to pay you.
        </p>
      </header>

      <section className="px-5">
        <div className="jade-panel rounded-3xl border border-border/60 p-6 text-center">
          <div className="mx-auto w-fit rounded-3xl bg-card p-5 text-foreground">
            <QrCode value={`${currentUser.suzhiId}:${amount || "open"}`} size={216} />
          </div>
          <p className="mt-5 font-display text-lg font-semibold">{currentUser.name}</p>
          <p className="text-sm text-muted-foreground">{currentUser.suzhiId}</p>
          {amount ? (
            <p className="mt-2 text-sm font-semibold gold-text">Requesting {amount} SUZHI</p>
          ) : null}
        </div>
      </section>

      <section className="space-y-3 px-5">
        <label className="block text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Request a fixed amount (optional)
        </label>
        <input
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="0.00 SUZHI"
          className="w-full rounded-2xl border border-border bg-card px-4 py-3 font-display text-lg outline-none focus:border-primary"
        />
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              navigator.clipboard?.writeText(currentUser.suzhiId);
              toast.success("Suzhi ID copied");
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold"
          >
            <Copy className="size-4" /> Copy ID
          </button>
          <button
            onClick={() => toast.success("QR shared with your contacts")}
            className="glow-ring inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
          >
            <Share2 className="size-4" /> Share QR
          </button>
        </div>
      </section>
    </div>
  );
}