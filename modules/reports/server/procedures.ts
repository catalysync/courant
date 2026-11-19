import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, getTableColumns, isNull } from "drizzle-orm";
import { z } from "zod";

import { database } from "@/database";
import { comments, reports, user, videos } from "@/database/schema";
import { adminProcedure, createTRPCRouter, protectedProcedure } from "@/trpc/init";

const REASONS = [
  "spam",
  "harassment",
  "hateful_or_abusive",
  "explicit_content",
  "copyright",
  "misleading",
  "other",
] as const;

/**
 * open: awaiting review. resolved: approved (action taken).
 * dismissed: rejected (no violation found).
 */
const STATUSES = ["open", "resolved", "dismissed"] as const;

/** Exact-match filter; a missing value must match NULL so duplicates are detected precisely. */
const sameTarget = (column: typeof reports.videoId | typeof reports.commentId | typeof reports.targetUserId, value: string | null) =>
  value ? eq(column, value) : isNull(column);

/** Trust & safety: report content + admin moderation queue. */
export const reportsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        videoId: z.string().uuid().nullish(),
        commentId: z.string().uuid().nullish(),
        targetUserId: z.string().nullish(),
        reason: z.enum(REASONS),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const videoId = input.videoId ?? null;
      const commentId = input.commentId ?? null;
      const targetUserId = input.targetUserId ?? null;

      if (!videoId && !commentId && !targetUserId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Nothing to report" });
      }

      // One open report per reporter per target: repeat clicks return the existing report.
      const [existing] = await database
        .select()
        .from(reports)
        .where(
          and(
            eq(reports.reporterId, ctx.user.id),
            eq(reports.status, "open"),
            sameTarget(reports.videoId, videoId),
            sameTarget(reports.commentId, commentId),
            sameTarget(reports.targetUserId, targetUserId),
          ),
        )
        .limit(1);
      if (existing) return existing;

      const [report] = await database
        .insert(reports)
        .values({
          reporterId: ctx.user.id,
          videoId,
          commentId,
          targetUserId,
          reason: input.reason,
          status: "open",
        })
        .returning();
      return report;
    }),

  /** Admin: reports in one status (default open), newest first, with joined target info. */
  getMany: adminProcedure
    .input(z.object({ status: z.enum(STATUSES).default("open") }))
    .query(async ({ input }) => {
      return database
        .select({
          ...getTableColumns(reports),
          reporter: user,
          video: videos,
          comment: comments,
        })
        .from(reports)
        .leftJoin(user, eq(reports.reporterId, user.id))
        .leftJoin(videos, eq(reports.videoId, videos.id))
        .leftJoin(comments, eq(reports.commentId, comments.id))
        .where(eq(reports.status, input.status))
        .orderBy(desc(reports.createdAt))
        .limit(100);
    }),

  /** Admin: how many reports sit in each status (feeds the queue tabs). */
  counts: adminProcedure.query(async () => {
    const rows = await database
      .select({ status: reports.status, total: count() })
      .from(reports)
      .groupBy(reports.status);
    const byStatus: Record<(typeof STATUSES)[number], number> = { open: 0, resolved: 0, dismissed: 0 };
    for (const row of rows) {
      if (row.status in byStatus) byStatus[row.status as (typeof STATUSES)[number]] = row.total;
    }
    return byStatus;
  }),

  /** Admin: approve (resolved), reject (dismissed) or reopen (open) a report. */
  resolve: adminProcedure
    .input(z.object({ id: z.string().uuid(), status: z.enum(STATUSES) }))
    .mutation(async ({ input }) => {
      const [updated] = await database
        .update(reports)
        .set({ status: input.status })
        .where(eq(reports.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND" });
      return updated;
    }),
});
