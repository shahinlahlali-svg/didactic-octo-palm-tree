"use client";

import { AlertTriangle, CheckCircle2, Terminal } from "lucide-react";

import { useWorker } from "@/components/worker-provider";
import { cn } from "@/lib/utils";

export function WorkerAlert({ className }: { className?: string }) {
  const worker = useWorker();
  if (!worker || worker.loading) return null;

  const online = worker.data?.online;
  if (online) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 text-xs text-muted-foreground",
          className,
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
        Local worker connected
        {worker.data?.ffmpeg_version ? (
          <span className="hidden text-muted-foreground/70 md:inline">
            · {worker.data.ffmpeg_version.split(" ").slice(0, 3).join(" ")}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-4 text-sm md:flex-row md:items-center md:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <div>
          <p className="font-medium text-amber-200">The local worker is offline</p>
          <p className="mt-0.5 text-xs text-amber-200/70">
            You can browse, import and plan splits, but rendering requires the
            worker running on this computer.
          </p>
        </div>
      </div>
      <code className="flex items-center gap-2 rounded-lg border border-amber-400/20 bg-black/30 px-3 py-1.5 font-mono text-[11px] text-amber-100">
        <Terminal className="h-3.5 w-3.5" /> bun run worker
      </code>
    </div>
  );
}
