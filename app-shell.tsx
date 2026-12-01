"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  CircleDot,
  Film,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Send,
  Settings,
  Share2,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { useWorker } from "@/components/worker-provider";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/new", label: "New split", icon: PlusCircle },
  { href: "/movies", label: "My movies", icon: Film },
  { href: "/publishing", label: "Publishing", icon: Send },
  { href: "/jobs", label: "Processing", icon: ListChecks },
  { href: "/social", label: "Social accounts", icon: Share2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

function WorkerIndicator() {
  const worker = useWorker();
  const online = Boolean(worker?.data?.online);
  const queue = worker?.data?.queue_depth ?? 0;

  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            online ? "bg-success animate-pulse-ring" : "bg-muted-foreground/50",
          )}
        />
        <span className="text-xs font-medium">
          {online ? "Worker online" : "Worker offline"}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
        {online
          ? queue > 0
            ? `${queue} job${queue === 1 ? "" : "s"} queued locally`
            : "Ready for local FFmpeg rendering"
          : "Start it with bun run worker"}
      </p>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-primary/10 text-foreground"
                : "text-muted-foreground hover:bg-accent/70 hover:text-foreground",
            )}
          >
            {active ? (
              <motion.span
                layoutId="nav-active"
                className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-brand-gradient"
              />
            ) : null}
            <item.icon
              className={cn(
                "h-4 w-4 transition-colors",
                active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
              )}
            />
            <span className="font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const initial = (user?.email ?? "?").slice(0, 1).toUpperCase();

  async function handleLogout() {
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/40 p-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-xs font-semibold text-white">
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{user?.email}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Local account
        </p>
      </div>
      <button
        onClick={handleLogout}
        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
        aria-label="Sign out"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLabel = useMemo(() => {
    const match = NAV.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
    if (match) return match.label;
    if (pathname.startsWith("/movies/")) return "Movie";
    return "Studio";
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border/70 bg-background/75 px-4 py-5 backdrop-blur-2xl lg:flex">
        <Link href="/dashboard" className="px-1">
          <Logo />
        </Link>

        <div className="mt-8 flex-1">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground/70">
            Workspace
          </p>
          <NavList />
        </div>

        <div className="space-y-3">
          <WorkerIndicator />
          <UserCard />
          <p className="px-1 text-center text-[10px] text-muted-foreground/60">
            Frame-accurate · local processing
          </p>
        </div>
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-background p-4 lg:hidden"
            >
              <div className="flex items-center justify-between px-1">
                <Logo />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md p-2 text-muted-foreground hover:bg-accent"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-8 flex-1">
                <NavList onNavigate={() => setMobileOpen(false)} />
              </div>
              <div className="space-y-3">
                <WorkerIndicator />
                <UserCard />
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Studio</span>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span className="font-medium">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/jobs" className="hidden md:block">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/50 px-3 py-1.5 text-[11px] text-muted-foreground transition hover:text-foreground">
                <CircleDot className="h-3 w-3 text-primary" />
                Exact splitter · AI selection off
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <Link href="/new">
              <Button variant="glow" size="sm" className="gap-1.5">
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New split</span>
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-10">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
