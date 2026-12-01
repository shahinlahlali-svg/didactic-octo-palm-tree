"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  CloudDownload,
  FileVideo,
  Info,
  Loader2,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ApiError, api, uploadMovie } from "@/lib/api";
import { cn, formatBytes } from "@/lib/utils";

const ACCEPTED = [".mp4", ".mov", ".mkv", ".webm", ".m4v"];
const MAX_BYTES = 6 * 1024 * 1024 * 1024;

type Tab = "upload" | "url";

function validateFile(file: File): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  if (!ACCEPTED.includes(extension)) {
    return "Unsupported format. Use MP4, MOV, MKV, WebM or M4V.";
  }
  if (file.size > MAX_BYTES) {
    return `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_BYTES)}.`;
  }
  return null;
}

export function ImportPanel() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("upload");
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Upload state
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"idle" | "uploading" | "analyzing">("idle");
  const [dragging, setDragging] = useState(false);

  // URL state
  const [url, setUrl] = useState("");
  const [urlTitle, setUrlTitle] = useState("");
  const [urlResult, setUrlResult] = useState<{ ok: boolean; message: string } | null>(null);

  const selectFile = useCallback((next: File | null) => {
    setFileError(null);
    setError(null);
    if (!next) {
      setFile(null);
      return;
    }
    const problem = validateFile(next);
    if (problem) {
      setFileError(problem);
      setFile(null);
      return;
    }
    setFile(next);
    if (!title) setTitle(next.name.replace(/\.[^.]+$/, ""));
  }, [title]);

  async function submitUpload() {
    if (!file) {
      setFileError("Choose a video file first.");
      return;
    }
    if (!authorized) {
      setError("Confirm that you own this movie or are authorized to process it.");
      return;
    }
    setBusy(true);
    setError(null);
    setProgress(0);
    setPhase("uploading");
    try {
      const movie = await uploadMovie(file, {
        title,
        authorized,
        onProgress: (value) => {
          setProgress(value);
          if (value >= 100) setPhase("analyzing");
        },
      });
      toast.success("Movie imported and analyzed");
      router.push(`/movies/${movie.id}`);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Upload failed";
      setError(message);
      setPhase("idle");
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function submitUrl() {
    if (!url.trim()) {
      setError("Enter a direct video URL.");
      return;
    }
    if (!authorized) {
      setError("Confirm that you own this video or are authorized to process it.");
      return;
    }
    setBusy(true);
    setError(null);
    setUrlResult(null);
    try {
      const movie = await api.movies.importUrl(url.trim(), urlTitle, authorized);
      const check = (movie as typeof movie & {
        import_check?: { reason?: string };
      }).import_check;
      toast.success("Source accepted — importing with the local worker");
      setUrlResult({
        ok: true,
        message: check?.reason ?? "Direct video source accepted.",
      });
      router.push(`/movies/${movie.id}`);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Import failed";
      setError(message);
      setUrlResult({ ok: false, message });
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
      <Card className="overflow-hidden">
        <div className="flex border-b border-border/70">
          {(
            [
              { id: "upload", label: "Upload a movie", icon: UploadCloud },
              { id: "url", label: "Import from URL", icon: CloudDownload },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setError(null);
              }}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-2 px-4 py-4 text-sm font-medium transition-colors",
                tab === item.id
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {tab === item.id ? (
                <motion.span
                  layoutId="import-tab"
                  className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-brand-gradient"
                />
              ) : null}
            </button>
          ))}
        </div>

        <CardContent className="space-y-5 p-5 pt-5 md:p-6 md:pt-6">
          {tab === "upload" ? (
            <>
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  selectFile(event.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center transition",
                  dragging
                    ? "border-primary bg-primary/10"
                    : "border-border bg-muted/20 hover:border-primary/50 hover:bg-primary/[0.04]",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED.join(",")}
                  className="hidden"
                  onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
                />
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card">
                  <FileVideo className="h-5 w-5 text-primary" />
                </span>
                <p className="text-sm font-medium">
                  Drag & drop your movie, or click to browse
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  MP4 · MOV · MKV · WebM · M4V — up to {formatBytes(MAX_BYTES)}
                </p>
              </div>

              {file ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/60 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileVideo className="h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => selectFile(null)}
                    className="text-muted-foreground transition hover:text-foreground"
                    aria-label="Remove file"
                    disabled={busy}
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              {fileError ? (
                <p className="text-xs text-destructive">{fileError}</p>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="title">Movie title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. The Long Journey (2019)"
                  maxLength={200}
                  disabled={busy}
                />
              </div>

              {phase !== "idle" ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {phase === "uploading"
                        ? `Uploading… ${progress}%`
                        : "Upload complete — analyzing the video…"}
                    </span>
                    <span>{formatBytes(file?.size ?? 0)}</span>
                  </div>
                  <Progress value={phase === "uploading" ? progress : 100} />
                </div>
              ) : null}

              <AuthorizationCheck
                checked={authorized}
                onChange={setAuthorized}
                disabled={busy}
              />

              {error ? <ErrorNote message={error} /> : null}

              <Button
                variant="glow"
                size="lg"
                className="w-full"
                onClick={submitUpload}
                disabled={busy || !file}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                {busy ? "Importing movie…" : "Upload and open project"}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="url">Direct video URL</Label>
                <Input
                  id="url"
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://cdn.example.com/authorized-movie.mp4"
                  disabled={busy}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Only direct links to authorized video files work. Streaming
                  platforms, logins, paywalls and DRM-protected sources are not
                  bypassed.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="url-title">Title (optional)</Label>
                <Input
                  id="url-title"
                  value={urlTitle}
                  onChange={(event) => setUrlTitle(event.target.value)}
                  placeholder="Detected from the file name when empty"
                  maxLength={200}
                  disabled={busy}
                />
              </div>

              <AuthorizationCheck
                checked={authorized}
                onChange={setAuthorized}
                disabled={busy}
              />

              {urlResult ? (
                <div
                  className={cn(
                    "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                    urlResult.ok
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-destructive/30 bg-destructive/10 text-destructive",
                  )}
                >
                  {urlResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{urlResult.message}</span>
                </div>
              ) : null}

              {error ? <ErrorNote message={error} /> : null}

              <Button
                variant="glow"
                size="lg"
                className="w-full"
                onClick={submitUrl}
                disabled={busy || !url.trim()}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudDownload className="h-4 w-4" />
                )}
                {busy ? "Checking the source…" : "Validate and import"}
              </Button>

              <button
                onClick={() => setTab("upload")}
                className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                The source can&apos;t be imported? Upload the file instead
              </button>
            </>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Info className="h-4 w-4 text-secondary" />
              What happens next
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {[
              "The movie is analyzed with FFprobe for its exact duration.",
              "You choose a part duration: 5, 10, 15, 20, 30 minutes or custom.",
              "The local worker cuts consecutive parts with exact boundaries.",
              "Every part is validated against the planned timeline.",
              "Re-split any part into shorter consecutive clips.",
            ].map((step, index) => (
              <div key={step} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-[10px] font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="text-xs leading-relaxed">{step}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/[0.04]">
          <CardContent className="space-y-2 p-5">
            <div className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Local by design
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Video analysis and rendering happen on this computer. Nothing is
              uploaded to a cloud GPU or AI service. When the local worker is
              offline, imports and plans are kept and processing waits.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AuthorizationCheck({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition",
        checked
          ? "border-primary/40 bg-primary/[0.06]"
          : "border-border/80 bg-muted/20 hover:border-primary/30",
        disabled && "cursor-not-allowed opacity-70",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
      />
      <span className="text-xs leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">
          I confirm I own this movie or am authorized to process it.
        </span>{" "}
        BELK does not bypass DRM, login walls, paywalls or platform download
        restrictions.
      </span>
    </label>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
