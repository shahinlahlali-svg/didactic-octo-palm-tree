"use client";

import { AlertTriangle, Layers, Loader2, Scissors } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ApiError, api } from "@/lib/api";
import type { Part, Plan } from "@/lib/types";
import {
  cn,
  formatDurationWords,
  formatTimestamp,
  percent,
} from "@/lib/utils";

const CLIP_PRESETS = [30, 60, 90, 120, 300];

export function ResplitDialog({
  part,
  open,
  onOpenChange,
  onStarted,
}: {
  part: Part | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStarted: () => void;
}) {
  const [seconds, setSeconds] = useState(60);
  const [customMode, setCustomMode] = useState(false);
  const [customSeconds, setCustomSeconds] = useState("45");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);

  const effectiveSeconds = customMode ? Number(customSeconds) : seconds;
  const clipSeconds =
    Number.isFinite(effectiveSeconds) && effectiveSeconds > 0
      ? Math.round(effectiveSeconds)
      : 0;
  const invalid = Boolean(
    part && (clipSeconds < 5 || clipSeconds >= part.duration),
  );
  const existingClips = part?.clips.length ?? 0;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPlanError(null);
    setReplaceConfirmed(false);
    setSeconds(60);
    setCustomMode(false);
    setCustomSeconds("45");
  }, [open, part?.id]);

  useEffect(() => {
    if (!open || !part || invalid) {
      setPlan(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setPlanError(null);
      try {
        const result = await api.parts.plan(part.id, clipSeconds, controller.signal);
        setPlan(result);
      } catch (err) {
        if (!controller.signal.aborted) {
          setPlanError(
            err instanceof ApiError ? err.message : "Could not compute the clip plan",
          );
          setPlan(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [clipSeconds, invalid, open, part]);

  async function submit() {
    if (!part || invalid) return;
    if (existingClips > 0 && !replaceConfirmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.parts.split(part.id, {
        clip_seconds: clipSeconds,
        cut_mode: "accurate",
        replace: existingClips > 0,
      });
      toast.success("Clip job queued for the local worker");
      onStarted();
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not split this part";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-primary" />
            Split part {part?.part_number.toString().padStart(2, "0")} into clips
          </DialogTitle>
          <DialogDescription>
            Consecutive clips from start to end of the part. Nothing is skipped or
            reordered — AI scene selection stays disabled.
          </DialogDescription>
        </DialogHeader>

        {part ? (
          <>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/80 bg-muted/20 p-3 text-xs">
              <span className="text-muted-foreground">
                Part range:{" "}
                <span className="font-mono text-foreground">
                  {formatTimestamp(part.start_time)} – {formatTimestamp(part.end_time)}
                </span>
              </span>
              <span className="text-muted-foreground">
                Duration:{" "}
                <span className="text-foreground">{formatDurationWords(part.duration)}</span>
              </span>
            </div>

            <div className="space-y-2">
              <Label>Clip duration</Label>
              <div className="grid grid-cols-3 gap-2">
                {CLIP_PRESETS.filter((preset) => preset < part.duration).map((preset) => {
                  const active = !customMode && seconds === preset;
                  return (
                    <button
                      key={preset}
                      onClick={() => {
                        setCustomMode(false);
                        setSeconds(preset);
                      }}
                      className={cn(
                        "rounded-lg border px-2 py-2 text-xs font-medium transition",
                        active
                          ? "border-primary/60 bg-primary/15 text-primary"
                          : "border-border bg-card/50 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {preset >= 60
                        ? `${Number((preset / 60).toFixed(2))} min`
                        : `${preset} sec`}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCustomMode(true)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-xs font-medium transition",
                    customMode
                      ? "border-primary/60 bg-primary/15 text-primary"
                      : "border-border bg-card/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  Custom
                </button>
              </div>

              {customMode ? (
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    type="number"
                    min={5}
                    max={Math.floor(part.duration)}
                    step={1}
                    value={customSeconds}
                    onChange={(event) => setCustomSeconds(event.target.value)}
                    className="h-9"
                  />
                  <span className="text-xs text-muted-foreground">seconds per clip</span>
                </div>
              ) : null}
              {invalid ? (
                <p className="text-[11px] text-destructive">
                  Choose between 5 seconds and {Math.floor(part.duration)} seconds.
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-border/80 bg-muted/20 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Layers className="h-3.5 w-3.5" />
                  {loading ? "Calculating clips…" : "Planned clips"}
                </span>
                {plan ? (
                  <span className="font-medium">{plan.total_parts}</span>
                ) : null}
              </div>

              {planError ? (
                <p className="mt-2 text-[11px] text-destructive">{planError}</p>
              ) : plan ? (
                <>
                  <div className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full">
                    {plan.segments.map((segment) => (
                      <div
                        key={segment.index}
                        className="h-full bg-brand-gradient opacity-80"
                        style={{
                          width: `${(segment.duration / plan.duration) * 100}%`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      Last clip: {formatDurationWords(plan.last_part_duration)}
                    </span>
                    <span>
                      Covers {formatTimestamp(plan.covered_duration)} of{" "}
                      {formatTimestamp(plan.duration)}
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            {existingClips > 0 ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[11px] leading-relaxed text-amber-200/90">
                <input
                  type="checkbox"
                  checked={replaceConfirmed}
                  onChange={(event) => setReplaceConfirmed(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                  disabled={submitting}
                />
                <span>
                  This part already has {existingClips} clip
                  {existingClips === 1 ? "" : "s"}. Replacing deletes them and their
                  files.
                </span>
              </label>
            ) : null}

            {error ? (
              <p className="flex items-start gap-2 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            ) : null}

            {part.status !== "ready" ? (
              <p className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[11px] text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                This part is not rendered yet. Wait for the split job to finish.
              </p>
            ) : null}

            <Button
              variant="glow"
              className="w-full gap-2"
              onClick={submit}
              disabled={
                submitting ||
                invalid ||
                !plan ||
                !plan.valid ||
                part.status !== "ready" ||
                (existingClips > 0 && !replaceConfirmed)
              }
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Scissors className="h-4 w-4" />
              )}
              Queue {plan ? `${plan.total_parts} ` : ""}clips
            </Button>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
