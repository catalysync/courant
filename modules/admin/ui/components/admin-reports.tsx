"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { formatDistanceToNow } from "date-fns";
import { CheckIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { trpc } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type QueueStatus = "open" | "resolved" | "dismissed";

const TABS: { value: QueueStatus; label: string; empty: string }[] = [
  { value: "open", label: "Open", empty: "No open reports." },
  { value: "resolved", label: "Approved", empty: "No approved reports yet." },
  { value: "dismissed", label: "Rejected", empty: "No rejected reports yet." },
];

const REASON_LABELS: Record<string, string> = {
  spam: "Spam",
  harassment: "Harassment",
  hateful_or_abusive: "Hateful or abusive",
  explicit_content: "Explicit content",
  copyright: "Copyright",
  misleading: "Misleading",
  other: "Other",
};

const STATUS_BADGE: Record<QueueStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "" },
  resolved: { label: "Approved", className: "bg-emerald-600 text-white hover:bg-emerald-600" },
  dismissed: { label: "Rejected", className: "bg-muted text-muted-foreground hover:bg-muted" },
};

export const AdminReports = () => {
  const [status, setStatus] = useState<QueueStatus>("open");
  const { data: counts } = trpc.reports.counts.useQuery();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Approve a report when the content breaks the rules, or reject it when it does not.
          Use the toggle again to undo a decision.
        </p>
      </div>

      <div role="tablist" aria-label="Report status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const selected = status === tab.value;
          const total = counts?.[tab.value];
          return (
            <Button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={selected}
              variant={selected ? "default" : "outline"}
              size="sm"
              onClick={() => setStatus(tab.value)}
            >
              {tab.label}
              {typeof total === "number" && (
                <span className="ml-2 tabular-nums opacity-80">{total}</span>
              )}
            </Button>
          );
        })}
      </div>

      <Suspense key={status} fallback={<Skeleton className="h-40" />}>
        <ErrorBoundary fallback={<p className="text-muted-foreground">Could not load reports.</p>}>
          <ReportsList status={status} />
        </ErrorBoundary>
      </Suspense>
    </div>
  );
};

const ReportsList = ({ status }: { status: QueueStatus }) => {
  const utils = trpc.useUtils();
  const [reports] = trpc.reports.getMany.useSuspenseQuery({ status });
  const tab = TABS.find((t) => t.value === status) ?? TABS[0];

  const decide = trpc.reports.resolve.useMutation({
    onSuccess: (updated) => {
      const message =
        updated.status === "resolved"
          ? "Report approved"
          : updated.status === "dismissed"
            ? "Report rejected"
            : "Decision undone";
      toast.success(message);
      utils.reports.getMany.invalidate();
      utils.reports.counts.invalidate();
    },
    onError: () => toast.error("Could not update the report. Try again."),
  });

  if (!reports.length) {
    return <p className="text-sm text-muted-foreground">{tab.empty}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {reports.map((r) => {
        const busy = decide.isPending && decide.variables?.id === r.id;
        const reasonLabel = REASON_LABELS[r.reason] ?? r.reason;
        const badge = STATUS_BADGE[r.status as QueueStatus];

        return (
          <div key={r.id} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{reasonLabel}</Badge>
                {badge && status !== "open" && (
                  <Badge className={cn(badge.className)}>{badge.label}</Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                </span>
              </div>
              <div className="flex items-center gap-2" role="group" aria-label="Decision">
                <Button
                  size="sm"
                  variant={r.status === "resolved" ? "default" : "outline"}
                  aria-pressed={r.status === "resolved"}
                  aria-label={r.status === "resolved" ? "Undo approval" : "Approve report"}
                  disabled={busy}
                  onClick={() =>
                    decide.mutate({
                      id: r.id,
                      status: r.status === "resolved" ? "open" : "resolved",
                    })
                  }
                >
                  <CheckIcon className="size-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant={r.status === "dismissed" ? "secondary" : "ghost"}
                  aria-pressed={r.status === "dismissed"}
                  aria-label={r.status === "dismissed" ? "Undo rejection" : "Reject report"}
                  disabled={busy}
                  onClick={() =>
                    decide.mutate({
                      id: r.id,
                      status: r.status === "dismissed" ? "open" : "dismissed",
                    })
                  }
                >
                  <XIcon className="size-4 mr-1" />
                  Reject
                </Button>
              </div>
            </div>
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              {r.video ? (
                <p>
                  Video:{" "}
                  <Link href={`/videos/${r.video.id}`} className="text-primary hover:underline">
                    {r.video.title}
                  </Link>
                </p>
              ) : r.videoId ? (
                <p>Video: removed</p>
              ) : null}
              {r.comment && (
                <p className="break-words">
                  Comment: &ldquo;{r.comment.value.slice(0, 160)}&rdquo;
                </p>
              )}
              {r.targetUserId && (
                <p>
                  User:{" "}
                  <Link href={`/users/${r.targetUserId}`} className="text-primary hover:underline">
                    view profile
                  </Link>
                </p>
              )}
              <p>Reported by: {r.reporter?.name ?? "Unknown"}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
