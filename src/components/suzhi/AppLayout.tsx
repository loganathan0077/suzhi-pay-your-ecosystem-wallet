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

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (pathname.startsWith("/economy")) {
    return <div className="min-h-[100dvh] w-full overflow-x-hidden bg-slate-950">{children}</div>;
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-background overflow-hidden">
      <main className="no-scrollbar flex-1 overflow-y-auto pb-[90px] w-full max-w-md mx-auto">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 mx-auto w-full max-w-md border-t border-border/70 bg-card/95 px-2 pb-5 pt-2 backdrop-blur">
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
                    <span className="glow-ring -mt-7 mb-0.5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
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
