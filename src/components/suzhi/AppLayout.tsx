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
  
  const isAuthScreen = ["/login", "/verify-otp"].includes(pathname);

  return (
    <div className="min-h-screen bg-background pb-[90px]">
      <main className="mx-auto w-full max-w-md">{children}</main>

      {!isAuthScreen && (
        <nav
          className="z-50 w-full max-w-md border-t border-border/70 bg-card/95 px-2 pb-5 pt-2 backdrop-blur"
          style={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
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
      )}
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