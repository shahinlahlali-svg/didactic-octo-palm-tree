"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { mediaUrl } from "@/lib/api";

export function MediaPreviewDialog({
  open,
  onOpenChange,
  title,
  description,
  path,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  path: string | null;
}) {
  const source = mediaUrl(path);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {source ? (
          <video
            key={source}
            src={source}
            controls
            autoPlay
            playsInline
            className="aspect-video w-full rounded-xl border border-border bg-black"
          />
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-xl border border-border bg-muted/30 text-sm text-muted-foreground">
            This file is not rendered yet.
          </div>
        )}
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Streaming locally with byte-range support. Seeking works without
          downloading the entire file.
        </p>
      </DialogContent>
    </Dialog>
  );
}
