"use client";

import { Suspense, useState, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { toast } from "sonner";

import { trpc } from "@/trpc/client";
import { PAGE_DEFAULT_LIMIT } from "@/lib/constants";
import { InfiniteScroll } from "@/components/infinite-scroll";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useSession } from "@/lib/auth-client";

import { VideoGridCard, VideoGridCardSkeleton } from "@/modules/videos/ui/components/video-grid-card";
import { VideoRowCard, VideoRowCardSkeleton } from "@/modules/videos/ui/components/video-row-card";

interface VideosSectionProps {
  playlistId: string;
}

export const VideosSection = (props: VideosSectionProps) => {
  return (
    <Suspense fallback={<VideosSectionSkeleton />}>
      <ErrorBoundary fallback={<div className="py-8 text-center text-sm text-muted-foreground">Something went wrong</div>}>
        <VideosSectionSuspense {...props} />
      </ErrorBoundary>
    </Suspense>
  );
};

export const VideosSectionSkeleton = () => {
  return (
    <div>
      <div className="flex flex-col gap-4 gap-y-10 md:hidden">
        {Array.from({ length: 18 }).map((_, index) => (
          <VideoGridCardSkeleton key={index} />
        ))}
      </div>
      <div className="hidden flex-col gap-4 md:flex">
        {Array.from({ length: 18 }).map((_, index) => (
          <VideoRowCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
};

/** Overlays a selection checkbox on a card while the owner is in bulk-select mode. */
const Selectable = ({
  enabled,
  checked,
  onToggle,
  label,
  children,
}: {
  enabled: boolean;
  checked: boolean;
  onToggle: () => void;
  label: string;
  children: ReactNode;
}) => {
  if (!enabled) return <>{children}</>;
  return (
    <div className="relative">
      <div className="absolute left-2 top-2 z-10 rounded-md bg-background/90 p-1 shadow">
        <Checkbox
          checked={checked}
          onCheckedChange={onToggle}
          aria-label={`Select ${label}`}
        />
      </div>
      {children}
    </div>
  );
};

const VideosSectionSuspense = ({ playlistId }: VideosSectionProps) => {
  const [videos, query] = trpc.playlists.getVideos.useSuspenseInfiniteQuery(
    { limit: PAGE_DEFAULT_LIMIT, playlistId },
    { getNextPageParam: (lastPage) => lastPage.nextCursor },
  );
  const [playlist] = trpc.playlists.getOne.useSuspenseQuery({ id: playlistId });
  const { data: session } = useSession();
  const isOwner = session?.user?.id === playlist.userId;

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const utils = trpc.useUtils();

  const removeVideo = trpc.playlists.removeVideo.useMutation({
    onSuccess: (data) => {
      toast.success("Video removed from playlist");
      utils.playlists.getMany.invalidate();
      utils.playlists.getManyForVideo.invalidate({ videoId: data.videoId });
      utils.playlists.getOne.invalidate({ id: data.playlistId });
      utils.playlists.getVideos.invalidate({ playlistId: data.playlistId });
    },
    onError: () => {
      toast.error("Something went wrong");
    },
  });

  const removeVideos = trpc.playlists.removeVideos.useMutation({
    onSuccess: (data) => {
      toast.success(`Removed ${data.count} video${data.count === 1 ? "" : "s"} from playlist`);
      utils.playlists.getMany.invalidate();
      utils.playlists.getManyForVideo.invalidate();
      utils.playlists.getOne.invalidate({ id: data.playlistId });
      utils.playlists.getVideos.invalidate({ playlistId: data.playlistId });
      setSelected(new Set());
      setSelectMode(false);
    },
    onError: () => {
      toast.error("Something went wrong");
    },
  });

  const items = videos.pages.flatMap((page) => page.items);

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
      {isOwner && (
        <div
          role="toolbar"
          aria-label="Playlist video actions"
          className="flex flex-wrap items-center justify-between gap-2 mb-4"
        >
          {selectMode ? (
            <>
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
                  onClick={() => setSelected(new Set(items.map((v) => v.id)))}
                >
                  Select all loaded
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={selected.size === 0 || removeVideos.isPending}
                  onClick={() =>
                    removeVideos.mutate({ playlistId, videoIds: Array.from(selected) })
                  }
                >
                  Remove selected
                </Button>
              </div>
            </>
          ) : (
            <Button variant="outline" size="sm" className="ml-auto" onClick={() => setSelectMode(true)}>
              Select videos
            </Button>
          )}
        </div>
      )}
      <div className="flex flex-col gap-4 gap-y-10 md:hidden">
        {items.map((video) => (
          <Selectable
            key={video.id}
            enabled={isOwner && selectMode}
            checked={selected.has(video.id)}
            onToggle={() => toggle(video.id)}
            label={video.title}
          >
            <VideoGridCard
              data={video}
              onRemove={isOwner && !selectMode ? () => removeVideo.mutate({ playlistId, videoId: video.id }) : undefined}
            />
          </Selectable>
        ))}
      </div>
      <div className="hidden flex-col gap-4 md:flex">
        {items.map((video) => (
          <Selectable
            key={video.id}
            enabled={isOwner && selectMode}
            checked={selected.has(video.id)}
            onToggle={() => toggle(video.id)}
            label={video.title}
          >
            <VideoRowCard
              data={video}
              size="compact"
              onRemove={isOwner && !selectMode ? () => removeVideo.mutate({ playlistId, videoId: video.id }) : undefined}
            />
          </Selectable>
        ))}
      </div>
      <InfiniteScroll
        hasNextPage={query.hasNextPage}
        isFetchingNextPage={query.isFetchingNextPage}
        fetchNextPage={query.fetchNextPage}
      />
    </>
  );
};
