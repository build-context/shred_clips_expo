import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { confirmDeleteClip } from '@/lib/clipDelete';
import { type ClipRecord, deleteClipById, listClips, trimSegmentLengthMs } from '@/lib/clipsStorage';
import { DEFAULT_STACK_BACK_LABEL, useTabsStackBackLabel } from '@/lib/tabsStackBackLabelContext';

function pickStackBackTitleParam(raw: string | string[] | undefined): string | undefined {
  if (typeof raw === 'string') {
    const t = raw.trim();
    return t || undefined;
  }
  if (Array.isArray(raw) && typeof raw[0] === 'string') {
    const t = raw[0].trim();
    return t || undefined;
  }
  return undefined;
}

/** Pick a time likely to show real picture (many videos start with a short black lead-in). */
function pickThumbnailTimeMs(item: ClipRecord): number {
  const { trimStartMs, trimEndMs, sourceDurationMs } = item;
  if (trimEndMs > trimStartMs) {
    const len = trimEndMs - trimStartMs;
    const inset = Math.min(400, Math.max(33, Math.floor(len * 0.12)));
    return Math.min(trimStartMs + inset, Math.max(0, trimEndMs - 1));
  }
  const d = typeof sourceDurationMs === 'number' && sourceDurationMs > 0 ? sourceDurationMs : 0;
  if (d > 150) {
    return Math.min(300, Math.floor(d * 0.08));
  }
  return 0;
}

async function thumbnailUriWithFallbacks(videoUri: string, primaryMs: number): Promise<string | null> {
  const attempts = [
    primaryMs,
    0,
    Math.max(0, Math.floor(primaryMs / 2)),
  ];
  const seen = new Set<number>();
  for (const t of attempts) {
    const time = Math.max(0, Math.round(t));
    if (seen.has(time)) continue;
    seen.add(time);
    try {
      const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
        time,
        quality: 0.55,
      });
      if (uri) return uri;
    } catch {
      /* try next */
    }
  }
  return null;
}

function formatSegmentLength(ms: number): string {
  if (ms <= 0) return '—';
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)} s`;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function ClipRow({
  item,
  onPress,
  onDeleted,
}: {
  item: ClipRecord;
  onPress: () => void;
  onDeleted: () => void;
}) {
  const [thumbUri, setThumbUri] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);

  const handleDeletePress = useCallback(() => {
    confirmDeleteClip({
      onConfirm: async () => {
        await deleteClipById(item.id);
        onDeleted();
      },
    });
  }, [item.id, onDeleted]);

  useEffect(() => {
    let cancelled = false;
    setThumbError(false);
    setThumbUri(null);
    const timeMs = pickThumbnailTimeMs(item);
    (async () => {
      const uri = await thumbnailUriWithFallbacks(item.originalUri, timeMs);
      if (cancelled) return;
      if (uri) {
        setThumbUri(uri);
        setThumbError(false);
      } else {
        setThumbUri(null);
        setThumbError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [item.originalUri, item.trimStartMs, item.trimEndMs, item.sourceDurationMs]);

  const lengthLabel = formatSegmentLength(trimSegmentLengthMs(item));

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.rowMain, pressed && styles.rowPressed]}
        android_ripple={{ color: 'rgba(0,0,0,0.12)' }}>
        <View style={styles.thumbWrap}>
          {thumbUri && !thumbError ? (
            <Image source={{ uri: thumbUri }} style={styles.thumb} />
          ) : thumbError ? (
            <View style={[styles.thumb, styles.thumbPlaceholder]} />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder]}>
              <ActivityIndicator color="#888" />
            </View>
          )}
        </View>
        <Text style={styles.length}>{lengthLabel}</Text>
      </Pressable>
      <Pressable
        onPress={handleDeletePress}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Delete clip"
        style={({ pressed }) => [styles.rowDelete, pressed && styles.rowDeletePressed]}>
        <FontAwesome name="trash-o" size={20} color="#FF3B30" />
      </Pressable>
    </View>
  );
}

export default function ClipsScreen() {
  const router = useRouter();
  const [clips, setClips] = useState<ClipRecord[]>([]);
  const params = useLocalSearchParams<{ stackBackTitle?: string | string[] }>();
  const stackBackTitleParam = useMemo(
    () => pickStackBackTitleParam(params.stackBackTitle),
    [params.stackBackTitle],
  );
  const { setStackBackLabel } = useTabsStackBackLabel();

  useLayoutEffect(() => {
    const label = stackBackTitleParam ?? DEFAULT_STACK_BACK_LABEL;
    setStackBackLabel(label);
  }, [setStackBackLabel, stackBackTitleParam]);

  const openClipEditor = useCallback(
    (item: ClipRecord) => {
      router.push({
        pathname: '/clip-edit',
        params: {
          uri: encodeURIComponent(item.originalUri),
          clipId: item.id,
        },
      });
    },
    [router],
  );

  const reloadClips = useCallback(() => {
    void listClips().then(setClips);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const data = await listClips();
        if (!cancelled) setClips(data);
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  return (
    <FlatList
      data={clips}
      keyExtractor={(item) => item.id}
      contentContainerStyle={clips.length === 0 ? styles.emptyContainer : styles.list}
      ListEmptyComponent={<Text style={styles.emptyText}>No clips</Text>}
      renderItem={({ item }) => (
        <ClipRow item={item} onPress={() => openClipEditor(item)} onDeleted={reloadClips} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: 12,
    paddingBottom: 32,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    opacity: 0.55,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    minWidth: 0,
  },
  rowPressed: {
    opacity: 0.72,
  },
  rowDelete: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  rowDeletePressed: {
    opacity: 0.65,
  },
  thumbWrap: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  thumb: {
    width: 72,
    height: 72,
    backgroundColor: '#e8e8e8',
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  length: {
    fontSize: 17,
    fontWeight: '600',
    flex: 1,
  },
});
