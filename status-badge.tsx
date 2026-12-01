import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "default" | "secondary" | "success" | "warning" | "destructive" | "muted" | "outline" }
> = {
  ready: { label: "Ready", variant: "secondary" },
  importing: { label: "Importing", variant: "default" },
  pending: { label: "Pending", variant: "muted" },
  queued: { label: "Queued", variant: "default" },
  running: { label: "Processing", variant: "default" },
  splitting: { label: "Splitting", variant: "default" },
  processing: { label: "Rendering", variant: "default" },
  split: { label: "Split complete", variant: "success" },
  succeeded: { label: "Completed", variant: "success" },
  partial: { label: "Partially complete", variant: "warning" },
  failed: { label: "Failed", variant: "destructive" },
  cancelled: { label: "Cancelled", variant: "muted" },
  draft: { label: "Draft", variant: "muted" },
  scheduled: { label: "Scheduled", variant: "secondary" },
  manual_ready: { label: "Ready to post", variant: "warning" },
  published: { label: "Published", variant: "success" },
};

export function StatusBadge({ status }: { status?: string | null }) {
  const entry = STATUS_MAP[status ?? ""] ?? {
    label: status ?? "Unknown",
    variant: "muted" as const,
  };
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}
