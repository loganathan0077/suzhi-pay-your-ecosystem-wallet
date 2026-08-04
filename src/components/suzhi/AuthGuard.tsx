import { useAuth } from "@/hooks/use-auth";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const UNPROTECTED_ROUTES = ["/login", "/verify-otp", "/privacy", "/terms"];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { token, isLoading } = useAuth();
  const navigate = useNavigate();
  const { location } = useRouterState();
  const [mounted, setMounted] = useState(false);

  const isUnprotected = UNPROTECTED_ROUTES.includes(location.pathname);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !token && !isUnprotected) {
      navigate({ to: "/login", replace: true });
    }
  }, [isLoading, token, navigate, mounted, isUnprotected]);

  if (isUnprotected) {
    return <>{children}</>;
  }

  if (isLoading || !mounted) {
    return (
      <div className="flex h-full min-h-[60vh] items-center justify-center text-suzhi-300">
        Loading...
      </div>
    );
  }

  if (!token) {
    return null;
  }

  return <>{children}</>;
}
