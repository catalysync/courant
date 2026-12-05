/**
 * Picks the channel with the most videos in the list (ties go to the
 * first-seen channel). Used to headline the home shelves: the featured
 * shelf shows the dominant featured channel ("Dollie Blair" in the
 * artboards), and the recommended-channel shelf excludes it.
 */
export function pickDominantChannel<
  T extends { user: { id: string; name: string; image: string | null } },
>(videos: T[]): T["user"] | null {
  if (videos.length === 0) {
    return null;
  }

  const channels = new Map<string, { count: number; user: T["user"] }>();
  for (const video of videos) {
    const entry = channels.get(video.user.id) ?? {
      count: 0,
      user: video.user,
    };
    entry.count += 1;
    channels.set(video.user.id, entry);
  }

  let best: { count: number; user: T["user"] } | null = null;
  for (const entry of channels.values()) {
    if (!best || entry.count > best.count) {
      best = entry;
    }
  }

  return best?.user ?? null;
}
