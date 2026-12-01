"use client";

import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Movie } from "@/lib/types";
import { formatDurationWords, formatTimestamp } from "@/lib/utils";

export function ValidationCard({ movie }: { movie: Movie }) {
  const report = movie.validation;
  if (!report) return null;

  const checks = report.checks ?? [];
  const failed = checks.filter((check) => !check.ok);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Processing validation
        </CardTitle>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            report.valid
              ? "border-success/30 bg-success/10 text-success"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {report.valid ? "All checks passed" : `${failed.length} issue(s)`}
        </span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {checks.map((check) => (
            <div key={check.key} className="flex items-start gap-2 text-xs">
              {check.ok ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
              ) : (
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
              )}
              <div>
                <p className={check.ok ? "text-foreground" : "text-destructive"}>
                  {check.label}
                </p>
                {check.detail ? (
                  <p className="text-[11px] text-muted-foreground">{check.detail}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <span>
            Method: <span className="text-foreground">{report.method ?? "—"}</span>
          </span>
          <span>
            Planned coverage:{" "}
            <span className="text-foreground">
              {formatDurationWords(report.planned_coverage)}
            </span>
          </span>
          <span>
            Measured:{" "}
            <span className="text-foreground">
              {formatDurationWords(report.measured_coverage)}
            </span>
          </span>
          {report.source_duration ? (
            <span>
              Source:{" "}
              <span className="text-foreground">{formatTimestamp(report.source_duration)}</span>
            </span>
          ) : null}
        </div>

        {report.warnings && report.warnings.length > 0 ? (
          <div className="space-y-1 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-3">
            {report.warnings.map((warning) => (
              <p key={warning} className="flex items-start gap-2 text-[11px] text-amber-200">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                {warning}
              </p>
            ))}
          </div>
        ) : null}

        {report.parts && report.parts.length > 0 ? (
          <details className="group">
            <summary className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">
              Per-part measurements ({report.parts.length})
            </summary>
            <div className="mt-2 grid gap-1 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
              {report.parts.map((part) => (
                <div
                  key={part.index}
                  className="flex items-center justify-between rounded border border-border/60 bg-muted/20 px-2 py-1 font-mono"
                >
                  <span className="text-muted-foreground">
                    #{String(part.index).padStart(2, "0")}
                  </span>
                  <span>
                    {part.measured_duration !== null
                      ? `${part.measured_duration.toFixed(2)}s`
                      : "missing"}
                  </span>
                  <span
                    className={
                      part.delta !== null && Math.abs(part.delta) > 0.75
                        ? "text-amber-300"
                        : "text-muted-foreground"
                    }
                  >
                    {part.delta !== null ? `${part.delta > 0 ? "+" : ""}${part.delta.toFixed(2)}s` : "—"}
                  </span>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}
