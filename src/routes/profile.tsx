import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Bell,
  Fingerprint,
  KeyRound,
  LifeBuoy,
  Lock,
  Smartphone,
  Store,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Security — Suzhi Pay" },
      {
        name: "description",
        content: "Manage your Suzhi ID, PIN, biometrics, devices, backup and notifications.",
      },
      { property: "og:title", content: "Profile & Security — Suzhi Pay" },
      { property: "og:description", content: "Security settings for your Suzhi Wallet." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, logout } = useAuth();
  const [biometric, setBiometric] = useState(true);
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="space-y-6 px-5 pt-7">
      <header className="flex items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary font-display text-lg font-semibold text-primary">
          AM
        </span>
        <div>
          <h1 className="font-display text-xl font-semibold">{user?.name}</h1>
          <p className="text-sm text-muted-foreground">
            {user?.suzhi_id} · {user?.phone}
          </p>
          <p className="text-xs text-muted-foreground/70">Member since {"Active"}</p>
        </div>
      </header>

      <section className="jade-panel rounded-3xl border border-border/60 p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Wallet status</p>
        <p className="mt-1 font-display text-lg font-semibold">Verified · Device bound</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Keys are encrypted on-device. Suzhi covers all network fees.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-base font-semibold">Security</h2>
        <Toggle
          icon={Fingerprint}
          label="Biometric confirmation"
          hint="Fingerprint or Face ID for every payment"
          on={biometric}
          onChange={setBiometric}
        />
        <Toggle
          icon={Bell}
          label="Payment notifications"
          hint="Instant alerts for SUZHI in and out"
          on={notifications}
          onChange={setNotifications}
        />
        <Item icon={Lock} label="Change wallet PIN" hint="Last updated 12 days ago" />
        <Item icon={KeyRound} label="Wallet backup" hint="Encrypted recovery phrase" />
        <Item icon={Smartphone} label="Devices" hint="2 devices linked" />
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-base font-semibold">More</h2>
        <Link
          to="/merchant"
          className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3"
        >
          <Store className="size-5 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-semibold">Merchant wallet</p>
            <p className="text-xs text-muted-foreground">Sales, QR and settlements</p>
          </div>
        </Link>
        <Item
          icon={Wallet}
          label="Ecosystem services"
          hint="Market, Transport, Health, Education"
        />
        <Item icon={LifeBuoy} label="Help & fraud reporting" hint="24/7 Suzhi support" />
      </section>

      <p className="pb-2 text-center text-[11px] text-muted-foreground">
        Suzhi Pay · SUZHI settles on the Sui network. Closed-loop ecosystem use only.
      </p>
    </div>
  );
}

type IconType = typeof Lock;

function Item({ icon: Icon, label, hint }: { icon: IconType; label: string; hint: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
      <Icon className="size-5 text-primary" />
      <div className="flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function Toggle({
  icon: Icon,
  label,
  hint,
  on,
  onChange,
}: {
  icon: IconType;
  label: string;
  hint: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!on)}
      className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 text-left"
      aria-pressed={on}
    >
      <Icon className="size-5 text-primary" />
      <div className="flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <span
        className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
          on ? "bg-primary" : "bg-secondary"
        }`}
      >
        <span
          className={`size-5 rounded-full bg-background transition-transform ${
            on ? "translate-x-5" : ""
          }`}
        />
      </span>
    </button>
  );
}
