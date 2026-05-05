import { VerticalFeedPager } from '@/components/VerticalFeedPager';
import { getHomeFeedPosts } from '@/lib/feedMockData';
import { useNativeTabBarBottomInset } from '@/lib/nativeTabBarInset';
import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const HOME_FEED_POSTS = getHomeFeedPosts();

export default function FeedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarInset = useNativeTabBarBottomInset();
  /** Pager layout already clears the tab bar; keep copy/rail just above its top edge. */
  const bottomOverlayPadding = useMemo(() => 12, []);

  const onUserPress = useCallback(
    (userId: string) => {
      router.push(`/user/${encodeURIComponent(userId)}`);
    },
    [router],
  );

  return (
    <View style={styles.flex1} pointerEvents="box-none">
      <View style={[styles.pagerSlot, { marginBottom: tabBarInset }]} pointerEvents="box-none">
        <VerticalFeedPager
          data={HOME_FEED_POSTS}
          bottomOverlayPadding={bottomOverlayPadding}
          bottomContentBleed={tabBarInset}
          openLoginOnLastPage
          onUserPress={onUserPress}
        />
      </View>
      <View style={[styles.topSafe, { height: insets.top }]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
    backgroundColor: '#000',
  },
  pagerSlot: {
    flex: 1,
    overflow: 'visible',
  },
  topSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
});
