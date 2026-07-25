import { Link, useRouterState } from "@tanstack/react-router";
import { Home, QrCode as QrIcon, ScanLine, History, User } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/history", label: "History", icon: History },
  { to: "/scan", label: "Scan", icon: ScanLine, primary: true },
  { to: "/qr", label: "My QR", icon: QrIcon },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function PhoneShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen bg-background py-0 sm:py-8">
      <div className="mx-auto flex w-full max-w-[430px] flex-col overflow-hidden border-border bg-background sm:min-h-[860px] sm:rounded-[2.5rem] sm:border sm:shadow-[0_40px_90px_-40px_oklch(0_0_0/0.8)]">
        <main className="no-scrollbar flex-1 overflow-y-auto pb-28">{children}</main>

        <nav className="sticky bottom-0 z-20 border-t border-border/70 bg-card/95 px-2 pb-3 pt-2 backdrop-blur">
          <ul className="flex items-end justify-between">
            {tabs.map(({ to, label, icon: Icon, ...rest }) => {
              const primary = "primary" in rest && rest.primary;
              const active = pathname === to;
              return (
                <li key={to} className="flex-1">
                  <Link
                    to={to}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[11px] font-medium transition-colors",
                      active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {primary ? (
                      <span className="glow-ring -mt-7 mb-0.5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Icon className="size-6" />
                      </span>
                    ) : (
                      <Icon className="size-5" />
                    )}
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-3 px-5 pb-4 pt-7">
      <div>
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}