import { VerticalFeedPager } from '@/components/VerticalFeedPager';
import type { MockFeedPost } from '@/lib/feedMockData';

export type UserClipsFeedContentProps = {
  clips: MockFeedPost[];
  /** Zero-based index into `clips`; clamped to a valid range when non-empty. */
  initialIndex: number;
  bottomOverlayPadding: number;
  onUserPress?: (userId: string) => void;
  openLoginOnLastPage?: boolean;
};

/**
 * Full-screen vertical clip pager for a user’s clips, driven by an explicit list and start index
 * (e.g. from route params) so screens can mount it with dynamic content.
 */
export function UserClipsFeedContent({
  clips,
  initialIndex,
  bottomOverlayPadding,
  onUserPress,
  openLoginOnLastPage = false,
}: UserClipsFeedContentProps) {
  const safeIndex =
    clips.length === 0 ? 0 : Math.max(0, Math.min(initialIndex, clips.length - 1));
  const initialClipId = clips[safeIndex]?.id;

  return (
    <VerticalFeedPager
      data={clips}
      bottomOverlayPadding={bottomOverlayPadding}
      initialClipId={initialClipId}
      openLoginOnLastPage={openLoginOnLastPage}
      onUserPress={onUserPress}
    />
  );
}
