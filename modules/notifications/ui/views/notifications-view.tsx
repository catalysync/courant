"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { trpc } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { UserAvatar } from "@/components/user-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { InfiniteScroll } from "@/components/infinite-scroll";
import { useSession } from "@/lib/auth-client";

const MESSAGES: Record<string, string> = {
  new_subscriber: "subscribed to you",
  new_comment: "commented on your video",
  comment_reply: "replied to your comment",
  comment_reaction: "reacted to your comment",
  video_reaction: "liked your video",
  new_video: "uploaded a new video",
  tip_received: "sent you a tip",
  team_invite: "invited you to a team",
  mention: "mentioned you",
  live_started: "is now live",
};

export const NotificationsView = () => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-4">
      <Suspense fallback={<Skeleton className="h-40" />}>
        <ErrorBoundary fallback={<p className="text-muted-foreground">Error</p>}>
          <NotificationsInbox />
        </ErrorBoundary>
      </Suspense>
    </div>
  );
};

const NotificationsInbox = () => {
  const { data: session } = useSession();
  const utils = trpc.useUtils();
  const [pages, query] = trpc.notifications.getMany.useSuspenseInfiniteQuery(
    { limit: 20 },
    { getNextPageParam: (last) => last.nextCursor },
  );

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const markAll = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCount.invalidate();
      utils.notifications.getMany.invalidate();
      toast.success("All notifications marked as read");
    },
  });

  const markAsRead = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCount.invalidate();
      utils.notifications.getMany.invalidate();
    },
  });

  const markMany = trpc.notifications.markManyAsRead.useMutation({
    onSuccess: (data) => {
      toast.success(`Marked ${data.count} notification${data.count === 1 ? "" : "s"} as read`);
      utils.notifications.getUnreadCount.invalidate();
      utils.notifications.getMany.invalidate();
      setSelected(new Set());
      setSelectMode(false);
    },
    onError: () => {
      toast.error("Something went wrong");
    },
  });

  if (!session?.user) {
    return <p className="text-muted-foreground">Sign in to see notifications.</p>;
  }

  const items = pages.pages.flatMap((p) => p.items);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitSelectMode = () => {
    setSelected(new Set());
    setSelectMode(false);
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BellIcon className="size-5" />
          <h1 className="text-xl font-bold">Notifications</h1>
        </div>
        {items.length > 0 && !selectMode && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setSelectMode(true)}>
              Select
            </Button>
            <Button variant="ghost" size="sm" disabled={markAll.isPending} onClick={() => markAll.mutate()}>
              <CheckCheckIcon className="size-4 mr-2" />
              Mark all read
            </Button>
          </div>
        )}
      </div>

      {selectMode && (
        <div
          role="toolbar"
          aria-label="Notification bulk actions"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2"
        >
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {selected.size} selected
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={exitSelectMode}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={items.length === 0 || selected.size === items.length}
              onClick={() => setSelected(new Set(items.map((n) => n.id)))}
            >
              Select all loaded
            </Button>
            <Button
              size="sm"
              disabled={selected.size === 0 || markMany.isPending}
              onClick={() => markMany.mutate({ ids: Array.from(selected) })}
            >
              <CheckCheckIcon className="size-4 mr-2" />
              Mark selected read
            </Button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notifications yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((n) => {
            const href = n.videoId
              ? `/videos/${n.videoId}`
              : n.actorId
                ? `/users/${n.actorId}`
                : "#";
            const content = (
              <>
                <div className="flex items-start gap-3">
                  {n.actor && <UserAvatar size="sm" imageUrl={n.actor.image} name={n.actor.name} />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{n.actor?.name ?? "Someone"}</span>{" "}
                      {MESSAGES[n.type] ?? n.type}
                    </p>
                    {n.video?.title && (
                      <p className="text-xs text-muted-foreground truncate">{n.video.title}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(n.createdAt, { addSuffix: true })}
                    </p>
                  </div>
                  {!n.readAt && (
                    <span className="sr-only">Unread.</span>
                  )}
                  {!n.readAt && <span aria-hidden="true" className="size-2 rounded-full bg-primary mt-1.5" />}
                </div>
              </>
            );
            const row =
              n.videoId || n.actorId ? (
                <Link
                  href={href}
                  onClick={() => !n.readAt && markAsRead.mutate({ id: n.id })}
                  className="block rounded-xl border p-3 hover:bg-muted transition-colors"
                >
                  {content}
                </Link>
              ) : (
                <div className="rounded-xl border p-3">{content}</div>
              );
            return selectMode ? (
              <div key={n.id} className="flex items-start gap-2">
                <Checkbox
                  className="mt-4 shrink-0"
                  checked={selected.has(n.id)}
                  onCheckedChange={() => toggle(n.id)}
                  aria-label={`Select notification from ${n.actor?.name ?? "someone"}`}
                />
                <div className="min-w-0 flex-1">{row}</div>
              </div>
            ) : (
              <div key={n.id}>{row}</div>
            );
          })}
          <InfiniteScroll
            isManual
            hasNextPage={query.hasNextPage}
            isFetchingNextPage={query.isFetchingNextPage}
            fetchNextPage={query.fetchNextPage}
          />
        </div>
      )}
    </>
  );
};
