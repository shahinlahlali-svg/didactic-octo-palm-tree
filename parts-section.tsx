"use client";

import {
  Download,
  Film,
  FileJson,
  Layers,
  Loader2,
  Play,
  Scissors,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { MediaPreviewDialog } from "@/components/media-preview-dialog";
import { ResplitDialog } from "@/components/resplit-dialog";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { api, ApiError, downloadBlob, mediaUrl } from "@/lib/api";
import type { Clip, Movie, Part } from "@/lib/types";
import {
  cn,
  formatBytes,
  formatDurationWords,
  formatTimestamp,
} from "@/lib/utils";

export function PartsSection({
  movie,
  onRefresh,
}: {
  movie: Movie;
  onRefresh: () => void;
}) {
  const parts = movie.parts ?? [];
  const [preview, setPreview] = useState<{
    title: string;
    description?: string;
    path: string | null;
  } | null>(null);
  const [resplitPart, setResplitPart] = useState<Part | null>(null);
  const [metadataBusy, setMetadataBusy] = useState(false);
  const [deletingClip, setDeletingClip] = useState<string | null>(null);

  async function exportMetadata() {
    setMetadataBusy(true);
    try {
      const blob = await api.movies.metadata(movie.id);
      await downloadBlob(
        blob,
        `${movie.title.replace(/[^a-z0-9-_ ]/gi, "").replace(/\s+/g, "-")}-metadata.json`,
      );
      toast.success("Sequence metadata exported");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not export metadata");
    } finally {
      setMetadataBusy(false);
    }
  }

  async function deleteClip(clip: Clip) {
    if (!window.confirm(`Delete clip ${clip.clip_number}? The file is removed from disk.`)) {
      return;
    }
    setDeletingClip(clip.id);
    try {
      await api.clips.remove(clip.id);
      toast.success("Clip deleted");
      onRefresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete the clip");
    } finally {
      setDeletingClip(null);
    }
  }

  const readyParts = parts.filter((part) => part.status === "ready").length;

  return (
    <section className="space-y-4" id="parts">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Layers className="h-5 w-5 text-primary" />
            Parts
            <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {readyParts}/{parts.length || 0}
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Consecutive segments of the original movie, in order.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={exportMetadata}
            disabled={metadataBusy || parts.length === 0}
          >
            {metadataBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileJson className="h-3.5 w-3.5" />
            )}
            Metadata
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="gap-1.5"
            asChild
            disabled={readyParts === 0}
          >
            <a href={mediaUrl(movie.zip_url) ?? "#"} download>
              <Download className="h-3.5 w-3.5" />
              Download all (ZIP)
            </a>
          </Button>
        </div>
      </div>

      {parts.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No parts rendered yet"
          description="Choose a part duration in the split settings and start the job. The original movie stays untouched."
        />
      ) : (
        <div className="space-y-4">
          {parts.map((part) => (
            <PartCard
              key={part.id}
              part={part}
              onPreview={(target) => setPreview(target)}
              onResplit={() => setResplitPart(part)}
              onDeleteClip={deleteClip}
              deletingClip={deletingClip}
            />
          ))}
        </div>
      )}

      <MediaPreviewDialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        title={preview?.title ?? "Preview"}
        description={preview?.description}
        path={preview?.path ?? null}
      />

      <ResplitDialog
        part={resplitPart}
        open={Boolean(resplitPart)}
        onOpenChange={(open) => {
          if (!open) setResplitPart(null);
        }}
        onStarted={onRefresh}
      />
    </section>
  );
}

function PartCard({
  part,
  onPreview,
  onResplit,
  onDeleteClip,
  deletingClip,
}: {
  part: Part;
  onPreview: (target: { title: string; description: string; path: string | null }) => void;
  onResplit: () => void;
  onDeleteClip: (clip: Clip) => void;
  deletingClip: string | null;
}) {
  const readyClips = part.clips.filter((clip) => clip.status === "ready");

  return (
    <div className="panel overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/10 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 font-mono text-sm font-semibold text-primary">
            {String(part.part_number).padStart(2, "0")}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold">
                Part {String(part.part_number).padStart(2, "0")}
              </p>
              <StatusBadge status={part.status} />
              <span className="rounded border border-border bg-card/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {part.cut_mode === "accurate" ? "frame-accurate" : "keyframe copy"}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {formatTimestamp(part.start_time)} – {formatTimestamp(part.end_time)}
              <span className="ml-2 text-muted-foreground/70">
                ({formatDurationWords(part.duration)})
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] text-muted-foreground">
            {formatBytes(part.size_bytes)}
            {part.clips.length > 0 ? ` · ${part.clips.length} clips` : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={() =>
              onPreview({
                title: `Part ${String(part.part_number).padStart(2, "0")}`,
                description: `${formatTimestamp(part.start_time)} – ${formatTimestamp(
                  part.end_time,
                )} · ${formatDurationWords(part.duration)}`,
                path: part.preview_url,
              })
            }
            disabled={!part.preview_url}
          >
            <Play className="h-3.5 w-3.5" /> Preview
          </Button>
          <Button variant="outline" size="sm" asChild disabled={!part.download_url}>
            <a
              href={mediaUrl(part.download_url) ?? "#"}
              download={`part-${String(part.part_number).padStart(2, "0")}.mp4`}
            >
              <Download className="h-3.5 w-3.5" /> MP4
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={onResplit}
            disabled={part.status !== "ready"}
          >
            <Scissors className="h-3.5 w-3.5" /> Split again
          </Button>
          {readyClips.length > 0 ? (
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <a href={mediaUrl(part.zip_url) ?? "#"} download>
                <Layers className="h-3.5 w-3.5" /> Clips ZIP
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      {part.error_message ? (
        <p className="border-b border-border/60 bg-destructive/[0.06] px-4 py-2 text-[11px] text-destructive">
          {part.error_message}
        </p>
      ) : null}

      {part.clips.length > 0 ? (
        <div className="divide-y divide-border/50">
          {part.clips.map((clip) => (
            <div
              key={clip.id}
              className="flex flex-col gap-2 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Film className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span className="font-mono text-[11px] text-muted-foreground">
                  Clip {String(clip.clip_number).padStart(2, "0")}
                </span>
                <span className="font-mono text-[11px] text-foreground">
                  {formatTimestamp(clip.relative_start)} – {formatTimestamp(clip.relative_end)}
                </span>
                <span className="hidden text-[11px] text-muted-foreground md:inline">
                  {formatDurationWords(clip.duration)} · {formatBytes(clip.size_bytes)}
                </span>
                <StatusBadge status={clip.status} />
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onPreview({
                      title: `Clip ${String(clip.clip_number).padStart(2, "0")} · Part ${String(
                        part.part_number,
                      ).padStart(2, "0")}`,
                      description: `${formatTimestamp(clip.relative_start)} – ${formatTimestamp(
                        clip.relative_end,
                      )} within the part · absolute ${formatTimestamp(
                        clip.start_time,
                      )} – ${formatTimestamp(clip.end_time)}`,
                      path: clip.preview_url,
                    })
                  }
                  disabled={!clip.preview_url}
                  aria-label="Preview clip"
                >
                  <Play className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  asChild
                  disabled={!clip.download_url}
                  aria-label="Download clip"
                >
                  <a
                    href={mediaUrl(clip.download_url) ?? "#"}
                    download={`part-${String(part.part_number).padStart(
                      2,
                      "0",
                    )}-clip-${String(clip.clip_number).padStart(2, "0")}.mp4`}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(
                    "text-muted-foreground hover:text-destructive",
                    deletingClip === clip.id && "opacity-50",
                  )}
                  onClick={() => onDeleteClip(clip)}
                  disabled={deletingClip === clip.id}
                  aria-label="Delete clip"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : part.status === "ready" ? (
        <p className="px-4 py-3 text-[11px] text-muted-foreground">
          No secondary clips yet. Use “Split again” to divide this part into shorter
          consecutive clips.
        </p>
      ) : null}
    </div>
  );
}
