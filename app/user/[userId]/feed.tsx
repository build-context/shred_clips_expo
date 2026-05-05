import { UserClipsFeedContent } from '@/components/UserClipsFeedContent';
import { getPostIndexForUser, getPostsForUser, isKnownUserId } from '@/lib/feedMockData';
import { useNavigation } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function UserFeedScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const rawUser = useLocalSearchParams<{ userId: string | string[] }>().userId;
  const rawClip = useLocalSearchParams<{ clipId?: string | string[] }>().clipId;

  const userId = typeof rawUser === 'string' ? rawUser : rawUser?.[0] ?? '';
  const clipId =
    typeof rawClip === 'string' ? rawClip : Array.isArray(rawClip) ? rawClip[0] : undefined;

  const posts = useMemo(() => (userId ? getPostsForUser(userId) : []), [userId]);
  const known = userId ? isKnownUserId(userId) : false;

  const initialIndex = useMemo(() => {
    if (!userId || !clipId) return 0;
    return getPostIndexForUser(userId, clipId);
  }, [userId, clipId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: userId ? `@${userId}` : 'Clips',
      headerStyle: { backgroundColor: '#000' },
      headerTintColor: '#fff',
      headerTitleStyle: { color: '#fff' },
      headerShadowVisible: false,
    });
  }, [navigation, userId]);

  const bottomOverlayPadding = useMemo(() => insets.bottom + 20, [insets.bottom]);

  const onUserPress = useCallback(
    (uid: string) => {
      router.push(`/user/${encodeURIComponent(uid)}`);
    },
    [router],
  );

  if (!userId || !known || posts.length === 0) {
    return (
      <View style={[styles.flex1, styles.center]}>
        <Text style={styles.muted}>No clips to show.</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backLabel}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.flex1}>
      <UserClipsFeedContent
        key={`${userId}-${initialIndex}`}
        clips={posts}
        initialIndex={initialIndex}
        bottomOverlayPadding={bottomOverlayPadding}
        openLoginOnLastPage={false}
        onUserPress={onUserPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
    backgroundColor: '#000',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  muted: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.75,
  },
  backBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  backLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
