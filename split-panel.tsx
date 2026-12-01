"use client";

import {
  AlertTriangle,
  Check,
  Clock,
  Gauge,
  Layers,
  Loader2,
  Scissors,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useWorker } from "@/components/worker-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ApiError, api } from "@/lib/api";
import type { Movie, Plan } from "@/lib/types";
import {
  cn,
  formatDurationWords,
  formatTimestamp,
  formatMinutesLabel,
  percent,
} from "@/lib/utils";

const PRESETS_MINUTES = [5, 10, 15, 20, 30];

type CutMode = "accurate" | "copy";

export function SplitPanel({
  movie,
  onStarted,
}: {
  movie: Movie;
  onStarted: () => void;
}) {
  const worker = useWorker();
  const [minutes, setMinutes] = useState(10);
  const [customMode, setCustomMode] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("7");
  const [cutMode, setCutMode] = useState<CutMode>("accurate");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const initialized = useRef(false);

  const existingParts = movie.parts_count ?? 0;
  const activeJob = movie.active_job;
  const busy = submitting || Boolean(activeJob);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (movie.split_seconds) {
      const value = movie.split_seconds / 60;
      setMinutes(value);
      if (!PRESETS_MINUTES.includes(value)) {
        setCustomMode(true);
        setCustomMinutes(String(Number(value.toFixed(2))));
      }
      return;
    }
    api
      .settings()
      .then((settings) => {
        const value = settings.default_split_seconds / 60;
        setMinutes(value);
        setCutMode(settings.default_cut_mode);
        if (!PRESETS_MINUTES.includes(value)) {
          setCustomMode(true);
          setCustomMinutes(String(Number(value.toFixed(2))));
        }
      })
      .catch(() => {
        /* defaults are fine */
      });
  }, [movie.split_seconds]);

  const effectiveMinutes = customMode ? Number(customMinutes) : minutes;
  const splitSeconds =
    Number.isFinite(effectiveMinutes) && effectiveMinutes > 0
      ? Math.round(effectiveMinutes * 60)
      : 0;
  const invalidDuration = splitSeconds < 5 || splitSeconds > 21600;

  useEffect(() => {
    if (!movie.duration || invalidDuration) {
      setPlan(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPlanLoading(true);
      setPlanError(null);
      try {
        const result = await api.movies.plan(movie.id, splitSeconds, controller.signal);
        setPlan(result);
      } catch (err) {
        if (!controller.signal.aborted) {
          setPlanError(
            err instanceof ApiError ? err.message : "Could not compute the plan",
          );
          setPlan(null);
        }
      } finally {
        if (!controller.signal.aborted) setPlanLoading(false);
      }
    }, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [invalidDuration, movie.duration, movie.id, splitSeconds]);

  async function startSplit() {
    if (invalidDuration) return;
    if (existingParts > 0 && !replaceConfirmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.movies.split(movie.id, {
        split_seconds: splitSeconds,
        cut_mode: cutMode,
        replace: existingParts > 0,
      });
      toast.success(
        worker?.data?.online
          ? "Split queued — the local worker is starting"
          : "Split queued. Start the local worker to render it.",
      );
      onStarted();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not start the split";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-primary" />
            Split settings
          </CardTitle>
          <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            AI selection off
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-5">
        <div className="space-y-2">
          <Label>Part duration</Label>
          <div className="grid grid-cols-3 gap-2">
            {PRESETS_MINUTES.map((preset) => {
              const active = !customMode && minutes === preset;
              return (
                <button
                  key={preset}
                  onClick={() => {
                    setCustomMode(false);
                    setMinutes(preset);
                    setReplaceConfirmed(false);
                  }}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-xs font-medium transition",
                    active
                      ? "border-primary/60 bg-primary/15 text-primary"
                      : "border-border bg-card/50 text-muted-foreground hover:border-primary/30 hover:text-foreground",
                  )}
                >
                  {preset} min
                </button>
              );
            })}
            <button
              onClick={() => {
                setCustomMode(true);
                setReplaceConfirmed(false);
              }}
              className={cn(
                "rounded-lg border px-2 py-2 text-xs font-medium transition",
                customMode
                  ? "border-primary/60 bg-primary/15 text-primary"
                  : "border-border bg-card/50 text-muted-foreground hover:border-primary/30 hover:text-foreground",
              )}
            >
              Custom
            </button>
          </div>

          {customMode ? (
            <div className="flex items-center gap-2 pt-1">
              <Input
                type="number"
                min={1}
                max={360}
                step={1}
                value={customMinutes}
                onChange={(event) => {
                  setCustomMinutes(event.target.value);
                  setReplaceConfirmed(false);
                }}
                className="h-9"
              />
              <span className="text-xs text-muted-foreground">minutes per part</span>
            </div>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label>Cutting method</Label>
          <div className="grid gap-2">
            <button
              onClick={() => setCutMode("accurate")}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition",
                cutMode === "accurate"
                  ? "border-primary/60 bg-primary/10"
                  : "border-border bg-card/40 hover:border-primary/30",
              )}
            >
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  Frame-accurate
                  <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-primary">
                    recommended
                  </span>
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                  Re-encodes at exact timestamps. No gap, no repeated frames,
                  audio stays in sync.
                </span>
              </span>
            </button>
            <button
              onClick={() => setCutMode("copy")}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition",
                cutMode === "copy"
                  ? "border-primary/60 bg-primary/10"
                  : "border-border bg-card/40 hover:border-primary/30",
              )}
            >
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
              <span>
                <span className="text-sm font-medium">Fast keyframe copy</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                  No re-encode and very fast, but boundaries snap to keyframes, so
                  edges can be approximate.
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Gauge className="h-3.5 w-3.5" />
              {planLoading ? "Calculating plan…" : "Planned result"}
            </span>
            {plan ? (
              <span className="font-medium text-foreground">
                {plan.total_parts} part{plan.total_parts === 1 ? "" : "s"}
              </span>
            ) : null}
          </div>

          {planError ? (
            <p className="mt-2 text-[11px] text-destructive">{planError}</p>
          ) : invalidDuration ? (
            <p className="mt-2 text-[11px] text-destructive">
              Choose between 5 seconds and 6 hours per part.
            </p>
          ) : plan ? (
            <>
              <div className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full">
                {plan.segments.map((segment) => (
                  <div
                    key={segment.index}
                    className="h-full bg-brand-gradient opacity-80"
                    style={{ width: `${(segment.duration / plan.duration) * 100}%` }}
                    title={`Part ${segment.index + 1}: ${formatTimestamp(
                      segment.start,
                    )} – ${formatTimestamp(segment.end)}`}
                  />
                ))}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                <span>
                  Each part:{" "}
                  <span className="text-foreground">
                    {formatDurationWords(plan.split_seconds)}
                  </span>
                </span>
                <span>
                  Last part:{" "}
                  <span className="text-foreground">
                    {formatDurationWords(plan.last_part_duration)}
                  </span>
                </span>
                <span>
                  Coverage:{" "}
                  <span className="text-foreground">
                    {formatTimestamp(plan.covered_duration)} / {formatTimestamp(plan.duration)}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-success">
                  <Check className="h-3 w-3" /> Exact boundaries
                </span>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Enter a valid duration to preview the parts.
            </p>
          )}
        </div>

        {existingParts > 0 ? (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[11px] leading-relaxed text-amber-200/90">
            <input
              type="checkbox"
              checked={replaceConfirmed}
              onChange={(event) => setReplaceConfirmed(event.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
              disabled={busy}
            />
            <span>
              This movie already has {existingParts} part{existingParts === 1 ? "" : "s"}.
              Re-splitting deletes the existing parts, clips and files first.
            </span>
          </label>
        ) : null}

        {error ? (
          <p className="flex items-start gap-2 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        ) : null}

        {activeJob ? (
          <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/[0.06] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {activeJob.stage ?? "Processing"}
              </span>
              <span className="text-muted-foreground">{percent(activeJob.progress)}%</span>
            </div>
            <Progress value={activeJob.progress} className="h-1.5" />
          </div>
        ) : null}

        <Button
          variant="glow"
          size="lg"
          className="w-full gap-2"
          disabled={
            busy ||
            invalidDuration ||
            !plan ||
            !plan.valid ||
            !movie.has_file ||
            (existingParts > 0 && !replaceConfirmed)
          }
          onClick={startSplit}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Scissors className="h-4 w-4" />
          )}
          {existingParts > 0 ? "Re-split movie" : "Split into parts"}
        </Button>

        <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {worker?.data?.online
            ? "The local worker will render the parts in order and validate coverage."
            : "Jobs wait safely in the queue until the local worker is running."}
        </div>
      </CardContent>
    </Card>
  );
}

export { PRESETS_MINUTES };
