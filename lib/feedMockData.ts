export type MockFeedPost = {
  id: string;
  userId: string;
};

const USER_IDS = Array.from({ length: 8 }, (_, i) => `user_${i + 1}`);

/** Several mock clips per user (for profile grid); ids are stable per user index. */
function buildAllMockPosts(): MockFeedPost[] {
  const posts: MockFeedPost[] = [];
  for (const userId of USER_IDS) {
    for (let j = 0; j < 4; j += 1) {
      posts.push({ id: `${userId}_c${j}`, userId });
    }
  }
  return posts;
}

export const MOCK_FEED_POSTS: MockFeedPost[] = buildAllMockPosts();

/** Main tab feed: one clip per user (first clip each), first three users only. */
export function getHomeFeedPosts(): MockFeedPost[] {
  const onePerUser = USER_IDS.map((userId) => getPostsForUser(userId)[0]).filter(
    Boolean,
  ) as MockFeedPost[];
  return onePerUser.slice(0, 3);
}

export function getPostsForUser(userId: string): MockFeedPost[] {
  return MOCK_FEED_POSTS.filter((p) => p.userId === userId);
}

export function getPostIndexForUser(userId: string, clipId: string): number {
  const list = getPostsForUser(userId);
  const i = list.findIndex((p) => p.id === clipId);
  return i >= 0 ? i : 0;
}

export function isKnownUserId(userId: string): boolean {
  return USER_IDS.includes(userId);
}
