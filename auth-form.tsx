"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Film,
  Loader2,
  Lock,
  Mail,
  Scissors,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_URL, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";
const HEALTH_URL = `${API_URL}/api/health`;

const FEATURES = [
  { icon: Scissors, title: "Exact, gapless parts", text: "Every second covered once, in order." },
  { icon: Film, title: "Frame-accurate cutting", text: "Re-encode at exact boundaries on your machine." },
  { icon: ShieldCheck, title: "Local & private", text: "Your files never leave your computer." },
];

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnreachable, setBackendUnreachable] = useState(false);

  const isRegister = mode === "register";

  // A deployed UI without a reachable backend should say so instead of failing
  // silently on submit (e.g. a Vercel preview with no Python host yet).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    fetch(HEALTH_URL, { signal: controller.signal })
      .then((response) => setBackendUnreachable(!response.ok))
      .catch(() => setBackendUnreachable(true))
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, router, user]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (isRegister && password.length < 8) {
      setError("Use at least 8 characters for the password.");
      return;
    }
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email.trim(), password);
        toast.success("Account created. Welcome to BELK.");
      } else {
        await login(email.trim(), password);
        toast.success("Welcome back.");
      }
      router.replace("/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not complete the request.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-lines pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="hidden flex-col justify-between gap-16 lg:flex"
        >
          <div className="flex items-center justify-between">
            <Logo />
            <span className="rounded-full border border-border bg-card/60 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              v1.0 · exact splitter
            </span>
          </div>

          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              No scene guessing. Your full movie, in order.
            </p>
            <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight">
              Turn long movies into{" "}
              <span className="text-gradient">consecutive parts</span>, down to
              the frame.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
              BELK AI CLIPPER splits an authorized movie you own into equal parts
              from 5 to 30 minutes, preserves every second and lets you re-split
              any part into shorter clips. Processing runs locally with FFmpeg.
            </p>

            <div className="mt-10 grid gap-3">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="glass flex items-start gap-3 rounded-xl px-4 py-3"
                >
                  <feature.icon className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{feature.title}</p>
                    <p className="text-xs text-muted-foreground">{feature.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Only process movies you own or are authorized to use.
          </p>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mx-auto w-full max-w-md"
        >
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <Link href="/login" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
              BELK AI CLIPPER
            </Link>
          </div>

          <div className="panel relative overflow-hidden p-7 md:p-8">
            <div className="absolute inset-x-0 top-0 h-px bg-brand-gradient" />
            <h2 className="text-2xl font-semibold tracking-tight">
              {isRegister ? "Create your workspace" : "Welcome back"}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isRegister
                ? "Set up a local account. Everything stays on this computer."
                : "Sign in to manage your movies, parts and split jobs."}
            </p>

            {DEMO_MODE || backendUnreachable ? (
              <div className="mt-5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                <span className="font-medium">Live UI preview.</span> The Python
                processing backend is not hosted yet, so sign-in, upload and
                splitting are disabled in this demo.
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@studio.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isRegister ? "At least 8 characters" : "Your password"}
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              ) : null}

              <Button
                type="submit"
                variant="glow"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                {isRegister ? "Create account" : "Sign in"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {isRegister ? "Already have an account?" : "New to BELK?"}{" "}
              <Link
                href={isRegister ? "/login" : "/register"}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
            By continuing you confirm you will only process videos you own or are
            authorized to use. BELK never bypasses DRM or platform restrictions.
          </p>
        </motion.section>
      </div>
    </main>
  );
}
