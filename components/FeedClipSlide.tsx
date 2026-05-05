import { Pressable, StyleSheet, Text, View } from 'react-native';

export type FeedClipSlideProps = {
  userId: string;
  bottomOverlayPadding: number;
  /** Extend the video layer under fixed bottom chrome (e.g. native tab bar); non-interactive. */
  bottomContentBleed?: number;
  onUserPress?: (userId: string) => void;
};

export function FeedClipSlide({
  userId,
  bottomOverlayPadding,
  bottomContentBleed = 0,
  onUserPress,
}: FeedClipSlideProps) {
  const userLabel = (
    <Text style={styles.captionUser} numberOfLines={1}>
      @{userId}
    </Text>
  );

  return (
    <View style={styles.slide} pointerEvents="box-none">
      <View
        style={[
          styles.videoPlaceholder,
          bottomContentBleed > 0 ? { bottom: -bottomContentBleed } : null,
        ]}
        pointerEvents="none"
      />
      <View style={[styles.rightRail, { paddingBottom: bottomOverlayPadding }]} pointerEvents="box-none">
        <View style={styles.avatarRing}>
          <View style={styles.avatar} />
        </View>
        <Text style={styles.railIcon}>♡</Text>
        <Text style={styles.railLabel}>Like</Text>
        <Text style={styles.railIcon}>💬</Text>
        <Text style={styles.railLabel}>Chat</Text>
        <Text style={styles.railIcon}>↗</Text>
        <Text style={styles.railLabel}>Share</Text>
      </View>
      <View style={[styles.bottomCaption, { paddingBottom: bottomOverlayPadding }]} pointerEvents="box-none">
        {onUserPress ? (
          <Pressable onPress={() => onUserPress(userId)} hitSlop={10}>
            {userLabel}
          </Pressable>
        ) : (
          userLabel
        )}
        <Text style={styles.captionLine}>Placeholder clip — swipe up for next</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    backgroundColor: '#000',
    overflow: 'visible',
  },
  videoPlaceholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1a1a1a',
  },
  rightRail: {
    position: 'absolute',
    right: 8,
    bottom: 0,
    alignItems: 'center',
    gap: 4,
    width: 56,
  },
  avatarRing: {
    marginBottom: 12,
    padding: 2,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#444',
  },
  railIcon: {
    color: '#fff',
    fontSize: 28,
    textAlign: 'center',
  },
  railLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 10,
    opacity: 0.95,
  },
  bottomCaption: {
    position: 'absolute',
    left: 12,
    right: 72,
    bottom: 10,
  },
  captionUser: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 10,
  },
  captionLine: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
    lineHeight: 20,
  },
});
