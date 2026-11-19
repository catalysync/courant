"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FlagIcon, Loader2Icon } from "lucide-react";

import { trpc } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "hateful_or_abusive", label: "Hateful or abusive" },
  { value: "explicit_content", label: "Explicit content" },
  { value: "copyright", label: "Copyright" },
  { value: "misleading", label: "Misleading" },
  { value: "other", label: "Other" },
] as const;

type ReportReason = (typeof REPORT_REASONS)[number]["value"];

interface ReportTarget {
  videoId?: string;
  commentId?: string;
  targetUserId?: string;
}

interface ReportDialogProps extends ReportTarget {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Controlled report dialog. Lives outside any dropdown so closing the menu
 * cannot unmount it mid-report.
 */
export const ReportDialog = ({
  open,
  onOpenChange,
  videoId,
  commentId,
  targetUserId,
}: ReportDialogProps) => {
  const [reason, setReason] = useState<ReportReason | null>(null);

  const create = trpc.reports.create.useMutation({
    onSuccess: () => {
      toast.success("Report submitted. Thanks for helping keep Courant safe.");
      onOpenChange(false);
      setReason(null);
    },
    onError: (e) => toast.error(e.message || "Could not submit report"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Report this content</DialogTitle>
          <DialogDescription>Why are you reporting this?</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1" role="group" aria-label="Report reason">
          {REPORT_REASONS.map((r) => {
            const selected = reason === r.value;
            return (
              <button
                key={r.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setReason(r.value)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected ? "border-primary bg-primary/10" : "hover:bg-muted",
                )}
              >
                {r.label}
              </button>
            );
          })}
        </div>
        <DialogFooter>
          <Button
            type="button"
            disabled={!reason || create.isPending}
            onClick={() => {
              if (reason) {
                create.mutate({
                  videoId: videoId ?? null,
                  commentId: commentId ?? null,
                  targetUserId: targetUserId ?? null,
                  reason,
                });
              }
            }}
          >
            {create.isPending && <Loader2Icon className="size-4 mr-2 animate-spin" />}
            Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** Button that opens the report dialog. Kept for the video menu. */
export const ReportButton = (target: ReportTarget) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full justify-start rounded-none px-2"
        onClick={() => setOpen(true)}
      >
        <FlagIcon className="size-4 mr-2" />
        Report
      </Button>
      <ReportDialog open={open} onOpenChange={setOpen} {...target} />
    </>
  );
};
