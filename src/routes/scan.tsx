import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Image, ScanLine, Zap } from "lucide-react";
// TODO: Fetch contacts from backend
const contacts = [
  { name: "Suzhi Market", suzhiId: "SZ-20000117", initials: "SM" },
  { name: "Priya Nair", suzhiId: "SZ-10004821", initials: "PN" },
];

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "Scan & Pay — Suzhi Pay" },
      {
        name: "description",
        content: "Scan any Suzhi QR code to pay a merchant or person instantly in SUZHI.",
      },
      { property: "og:title", content: "Scan & Pay — Suzhi Pay" },
      { property: "og:description", content: "Point, scan, confirm. SUZHI payments in seconds." },
    ],
  }),
  component: ScanPage,
});

function ScanPage() {
  const navigate = useNavigate();
  const [torch, setTorch] = useState(false);

  return (
    <div className="space-y-6">
      <header className="px-5 pt-7">
        <h1 className="font-display text-2xl font-semibold">Scan & Pay</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Align the Suzhi QR inside the frame.
        </p>
      </header>

      <div className="px-5">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-[oklch(0.15_0.03_173)]">
          <div className="absolute inset-0 opacity-40 [background:radial-gradient(circle_at_50%_40%,oklch(0.4_0.08_168),transparent_65%)]" />
          <div className="absolute inset-8 rounded-2xl border border-primary/40" />
          {[
            "left-6 top-6 border-l-2 border-t-2 rounded-tl-xl",
            "right-6 top-6 border-r-2 border-t-2 rounded-tr-xl",
            "left-6 bottom-6 border-l-2 border-b-2 rounded-bl-xl",
            "right-6 bottom-6 border-r-2 border-b-2 rounded-br-xl",
          ].map((c) => (
            <span key={c} className={`absolute size-10 border-primary ${c}`} />
          ))}
          <span className="absolute inset-x-10 top-1/2 h-0.5 animate-pulse bg-primary/80" />
          <ScanLine className="absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-primary/40" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            onClick={() => setTorch((t) => !t)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
              torch
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            <Zap className="size-4" /> Flash
          </button>
          <button className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground">
            <Image className="size-4" /> From gallery
          </button>
        </div>
      </div>

      <section className="px-5">
        <h2 className="mb-3 font-display text-base font-semibold">Nearby Suzhi merchants</h2>
        <ul className="space-y-2">
          {contacts.slice(0, 3).map((c) => (
            <li key={c.suzhiId}>
              <button
                onClick={() => navigate({ to: "/send", search: { to: c.suzhiId } })}
                className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 text-left transition-colors hover:border-primary/50"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
                  {c.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.suzhiId}</p>
                </div>
                <span className="text-xs font-semibold text-primary">Pay</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}