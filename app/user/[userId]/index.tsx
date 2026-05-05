import { Text, View } from '@/components/Themed';
import { getPostsForUser, isKnownUserId, type MockFeedPost } from '@/lib/feedMockData';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

function gridCellColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h + id.charCodeAt(i) * (i + 1)) % 360;
  return `hsl(${h}, 42%, 32%)`;
}

export default function UserProfileScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const raw = useLocalSearchParams<{ userId: string | string[] }>().userId;
  const userId = typeof raw === 'string' ? raw : raw?.[0] ?? '';

  const posts = useMemo(() => (userId ? getPostsForUser(userId) : []), [userId]);
  const known = userId ? isKnownUserId(userId) : false;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: userId ? `@${userId}` : 'Profile',
    });
  }, [navigation, userId]);

  const gap = 8;
  const pad = 12;
  const cellWidth = (width - pad * 2 - gap) / 2;
  const cellHeight = cellWidth * (16 / 9);

  const onClipPress = useCallback(
    (clipId: string) => {
      if (!userId) return;
      router.push({
        pathname: '/user/[userId]/feed',
        params: { userId, clipId },
      });
    },
    [router, userId],
  );

  const renderItem = useCallback(
    ({ item }: { item: MockFeedPost }) => (
      <Pressable
        onPress={() => onClipPress(item.id)}
        style={({ pressed }) => [
          styles.cell,
          {
            width: cellWidth,
            height: cellHeight,
            marginBottom: gap,
            backgroundColor: gridCellColor(item.id),
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      />
    ),
    [cellHeight, cellWidth, gap, onClipPress],
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={known && posts.length > 0 ? styles.row : undefined}
        contentContainerStyle={styles.gridContent}
        ListEmptyComponent={
          known ? (
            <Text style={styles.empty}>No clips yet.</Text>
          ) : userId ? (
            <Text style={styles.empty}>No mock clips for this user.</Text>
          ) : (
            <Text style={styles.empty}>Unknown user.</Text>
          )
        }
        renderItem={renderItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  gridContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 24,
  },
  row: {
    gap: 8,
  },
  cell: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  empty: {
    textAlign: 'center',
    marginTop: 32,
    opacity: 0.65,
  },
});
