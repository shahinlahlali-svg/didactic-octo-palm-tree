"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AppShell } from "@/components/app-shell";
import { WorkerStatusProvider } from "@/components/worker-provider";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, router, user]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5">
        <Logo />
        <div className="h-1 w-24 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-shimmer rounded-full bg-brand-gradient bg-[length:200%_auto]" />
        </div>
      </div>
    );
  }

  return (
    <WorkerStatusProvider>
      <AppShell>{children}</AppShell>
    </WorkerStatusProvider>
  );
}
