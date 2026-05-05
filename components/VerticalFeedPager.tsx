import { FeedClipSlide } from '@/components/FeedClipSlide';
import type { MockFeedPost } from '@/lib/feedMockData';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  View,
} from 'react-native';

export type VerticalFeedPagerProps = {
  data: MockFeedPost[];
  bottomOverlayPadding: number;
  /** Paint content under bottom chrome while layout stays above it (native tab bar). */
  bottomContentBleed?: number;
  /** If set, scroll to this post id on mount (must exist in `data`). */
  initialClipId?: string | null;
  /** When true, opening the last slide (by swipe) triggers login once until user leaves last slide. */
  openLoginOnLastPage?: boolean;
  onUserPress?: (userId: string) => void;
};

export function VerticalFeedPager({
  data,
  bottomOverlayPadding,
  bottomContentBleed = 0,
  initialClipId,
  openLoginOnLastPage = false,
  onUserPress,
}: VerticalFeedPagerProps) {
  const router = useRouter();
  const [pageHeight, setPageHeight] = useState(0);
  const canOpenLoginRef = useRef(true);
  const prevIndexRef = useRef(0);

  const initialIndex = useMemo(() => {
    if (!initialClipId || data.length === 0) return 0;
    const i = data.findIndex((p) => p.id === initialClipId);
    return i >= 0 ? i : 0;
  }, [data, initialClipId]);

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pageHeight <= 0 || data.length === 0) return;
      const { contentOffset } = e.nativeEvent;
      const index = Math.min(data.length - 1, Math.max(0, Math.round(contentOffset.y / pageHeight)));

      if (!openLoginOnLastPage) {
        prevIndexRef.current = index;
        return;
      }

      if (index < data.length - 1) {
        canOpenLoginRef.current = true;
      }

      if (
        index === data.length - 1 &&
        prevIndexRef.current !== data.length - 1 &&
        canOpenLoginRef.current
      ) {
        canOpenLoginRef.current = false;
        router.push('/login');
      }

      prevIndexRef.current = index;
    },
    [data.length, openLoginOnLastPage, pageHeight, router],
  );

  const renderItem: ListRenderItem<MockFeedPost> = useCallback(
    ({ item }) => (
      <View style={[styles.cell, { height: pageHeight }]} pointerEvents="box-none">
        <FeedClipSlide
          userId={item.userId}
          bottomOverlayPadding={bottomOverlayPadding}
          bottomContentBleed={bottomContentBleed}
          onUserPress={onUserPress}
        />
      </View>
    ),
    [bottomContentBleed, bottomOverlayPadding, onUserPress, pageHeight],
  );

  return (
    <View
      style={styles.flex1}
      pointerEvents="box-none"
      onLayout={(ev) => setPageHeight(Math.max(1, Math.round(ev.nativeEvent.layout.height)))}>
      {pageHeight > 0 && data.length > 0 ? (
        <FlatList
          style={styles.list}
          pointerEvents="box-none"
          removeClippedSubviews={false}
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          snapToAlignment="start"
          initialScrollIndex={initialIndex > 0 ? initialIndex : undefined}
          initialNumToRender={Math.min(Math.max(initialIndex + 2, 6), data.length)}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          getItemLayout={(_, index) => ({
            length: pageHeight,
            offset: pageHeight * index,
            index,
          })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
    backgroundColor: '#000',
    overflow: 'visible',
  },
  list: {
    flex: 1,
    backgroundColor: '#000',
    overflow: 'visible',
  },
  cell: {
    overflow: 'visible',
  },
});
