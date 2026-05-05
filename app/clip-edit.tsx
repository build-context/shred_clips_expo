import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ResizeMode,
  Video,
  type AVPlaybackStatus,
  type AVPlaybackStatusSuccess,
} from 'expo-av';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrimTimeline } from '@/components/TrimTimeline';
import { confirmDeleteClip } from '@/lib/clipDelete';
import { addClip, deleteClipById, getClipById, updateClipTrim } from '@/lib/clipsStorage';

/** When preview passes this close to trim end, jump back to trim start (native isLooping loops whole file). */
const TRIM_WRAP_LEAD_MS = 100;

export default function ClipEditScreen() {
  const { uri: uriParam, clipId: clipIdParam } = useLocalSearchParams<{
    uri?: string;
    clipId?: string;
  }>();
  const uri = useMemo(() => {
    const raw = typeof uriParam === 'string' ? uriParam : uriParam?.[0];
    if (!raw) return '';
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }, [uriParam]);

  const clipId = useMemo(() => {
    const raw = typeof clipIdParam === 'string' ? clipIdParam : clipIdParam?.[0];
    return raw?.trim() ? raw : undefined;
  }, [clipIdParam]);

  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const videoRef = useRef<Video | null>(null);

  const [durationMs, setDurationMs] = useState(1);
  const [trimStartMs, setTrimStartMs] = useState(0);
  const [trimEndMs, setTrimEndMs] = useState(1);
  const trimStartRef = useRef(0);
  const trimEndRef = useRef(1);
  trimStartRef.current = trimStartMs;
  trimEndRef.current = trimEndMs;

  const wasPlayingBeforeDragRef = useRef(false);
  const wasPlayingBeforePlayheadScrubRef = useRef(false);
  const playheadScrubbingRef = useRef(false);
  const playheadSeekRafRef = useRef<number | null>(null);
  const pendingPlayheadSeekMsRef = useRef<number | null>(null);
  const pausedForUploadRef = useRef(false);

  const [playbackMs, setPlaybackMs] = useState(0);

  const handleSave = useCallback(async () => {
    if (!uri) {
      Alert.alert('Save', 'Missing video.');
      return;
    }
    try {
      if (clipId) {
        await updateClipTrim(clipId, {
          trimStartMs,
          trimEndMs,
          sourceDurationMs: durationMs,
        });
      } else {
        await addClip({
          originalUri: uri,
          trimStartMs,
          trimEndMs,
          sourceDurationMs: durationMs,
        });
      }
      router.back();
    } catch (e) {
      Alert.alert('Save', e instanceof Error ? e.message : 'Could not save clip.');
    }
  }, [uri, clipId, trimStartMs, trimEndMs, durationMs, router]);

  const handleUpload = useCallback(async () => {
    const v = videoRef.current;
    if (v) {
      try {
        await v.pauseAsync();
      } catch {
        /* ignore */
      }
    }
    pausedForUploadRef.current = true;
    router.push('/login');
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void (async () => {
        if (!pausedForUploadRef.current) return;
        pausedForUploadRef.current = false;
        const v = videoRef.current;
        if (!v || cancelled) return;
        try {
          const status = await v.getStatusAsync();
          if (!status.isLoaded || cancelled) return;
          await v.playAsync();
        } catch {
          /* ignore */
        }
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const handleHeaderDelete = useCallback(() => {
    if (!clipId) return;
    confirmDeleteClip({
      onConfirm: async () => {
        await deleteClipById(clipId);
        router.back();
      },
    });
  }, [clipId, router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight:
        clipId != null
          ? () => (
              <Pressable
                onPress={handleHeaderDelete}
                accessibilityRole="button"
                accessibilityLabel="Delete clip"
                hitSlop={8}
                android_ripple={{
                  color: 'rgba(255, 255, 255, 0.22)',
                  borderless: true,
                  radius: 24,
                }}
                style={({ pressed }) => [
                  styles.headerDeleteBtn,
                  Platform.OS !== 'android' && pressed && styles.headerDeletePressed,
                ]}>
                <Text style={styles.headerDeleteLabel}>Delete</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, clipId, handleHeaderDelete]);

  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    if (status.positionMillis != null && !playheadScrubbingRef.current) {
      setPlaybackMs(status.positionMillis);
    }
    if (!status.isPlaying) return;
    const pos = status.positionMillis;
    if (pos == null) return;
    const end = trimEndRef.current;
    const start = trimStartRef.current;
    if (end > start + TRIM_WRAP_LEAD_MS && pos >= end - TRIM_WRAP_LEAD_MS) {
      videoRef.current?.setPositionAsync(start).catch(() => {});
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    const s = await v.getStatusAsync();
    if (!s.isLoaded) return;
    if (s.isPlaying) {
      await v.pauseAsync();
    } else {
      await v.playAsync();
    }
  }, []);

  const onPreviewMs = useCallback((ms: number) => {
    videoRef.current?.setPositionAsync(ms).catch(() => {});
  }, []);

  const onPlayheadSeek = useCallback((ms: number) => {
    const rounded = Math.round(ms / 33) * 33;
    pendingPlayheadSeekMsRef.current = rounded;
    if (playheadSeekRafRef.current != null) {
      cancelAnimationFrame(playheadSeekRafRef.current);
    }
    playheadSeekRafRef.current = requestAnimationFrame(() => {
      playheadSeekRafRef.current = null;
      const target = pendingPlayheadSeekMsRef.current;
      if (target == null) return;
      setPlaybackMs(target);
      videoRef.current?.setPositionAsync(target).catch(() => {});
    });
  }, []);

  const onPlayheadScrubStart = useCallback(async () => {
    playheadScrubbingRef.current = true;
    const v = videoRef.current;
    if (!v) return;
    try {
      const s = await v.getStatusAsync();
      wasPlayingBeforePlayheadScrubRef.current = Boolean(s.isLoaded && s.isPlaying);
      await v.pauseAsync();
    } catch {
      /* ignore */
    }
  }, []);

  const onPlayheadScrubEnd = useCallback(async () => {
    if (playheadSeekRafRef.current != null) {
      cancelAnimationFrame(playheadSeekRafRef.current);
      playheadSeekRafRef.current = null;
    }
    const pending = pendingPlayheadSeekMsRef.current;
    pendingPlayheadSeekMsRef.current = null;
    const v = videoRef.current;
    if (v && pending != null) {
      setPlaybackMs(pending);
      try {
        await v.setPositionAsync(pending);
      } catch {
        /* ignore */
      }
    }
    playheadScrubbingRef.current = false;
    if (!v) return;
    try {
      if (wasPlayingBeforePlayheadScrubRef.current) {
        await v.playAsync();
      }
    } catch {
      /* ignore */
    }
  }, []);

  const onDragStateChange = useCallback(
    async (dragging: false | 'start' | 'end') => {
      const v = videoRef.current;
      if (!v) return;
      if (dragging) {
        const s = await v.getStatusAsync();
        wasPlayingBeforeDragRef.current = Boolean(s.isLoaded && s.isPlaying);
        await v.pauseAsync();
      } else {
        if (wasPlayingBeforeDragRef.current) {
          await v.setPositionAsync(trimStartRef.current);
          await v.playAsync();
        }
      }
    },
    [],
  );

  const onVideoLoad = useCallback(
    async (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      const s = status as AVPlaybackStatusSuccess;
      const d = s.durationMillis;
      if (d == null || d <= 0) return;

      let start = 0;
      let end = d;
      if (clipId) {
        const clip = await getClipById(clipId);
        if (clip && clip.trimEndMs > 0) {
          start = Math.min(clip.trimStartMs, Math.max(0, clip.trimEndMs - 100));
          end = Math.min(clip.trimEndMs, d);
        }
      }
      setDurationMs(d);
      setTrimStartMs(start);
      setTrimEndMs(end);
      trimStartRef.current = start;
      trimEndRef.current = end;

      const v = videoRef.current;
      if (v) {
        await v.setIsLoopingAsync(false);
        await v.setPositionAsync(start);
        setPlaybackMs(start);
        await v.playAsync();
      }

      if (clipId && d > 0) {
        await updateClipTrim(clipId, { sourceDurationMs: d }).catch(() => {});
      }
    },
    [clipId],
  );

  if (!uri) {
    return (
      <View style={styles.centered}>
        <Text>No video to edit.</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.linkLabel}>Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.viewport}>
        <Pressable style={styles.viewportInner} onPress={togglePlayPause}>
          <Video
            ref={videoRef}
            style={styles.video}
            pointerEvents="none"
            source={{ uri }}
            useNativeControls={false}
            resizeMode={ResizeMode.CONTAIN}
            isLooping={false}
            progressUpdateIntervalMillis={100}
            onLoad={onVideoLoad}
            onPlaybackStatusUpdate={onPlaybackStatusUpdate}
          />
        </Pressable>
      </View>

      <View style={[styles.bottomStrip, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {!clipId ? (
          <Text style={styles.trimHint}>
            Drag handles for in/out. Tap video to pause/play. Original file is never cut.
          </Text>
        ) : null}
        <TrimTimeline
          videoUri={uri}
          durationMs={durationMs}
          trimStartMs={trimStartMs}
          trimEndMs={trimEndMs}
          playbackMs={playbackMs}
          onTrimStartChange={setTrimStartMs}
          onTrimEndChange={setTrimEndMs}
          onDragStateChange={onDragStateChange}
          onPreviewMs={onPreviewMs}
          onPlayheadSeek={onPlayheadSeek}
          onPlayheadScrubStart={onPlayheadScrubStart}
          onPlayheadScrubEnd={onPlayheadScrubEnd}
        />
        <View style={styles.actionRow}>
          <Pressable
            onPress={handleSave}
            hitSlop={8}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnHalf,
              styles.actionBtnPrimary,
              pressed && styles.actionBtnPressed,
            ]}>
            <Text style={styles.actionLabelPrimary}>Save</Text>
          </Pressable>
          <Pressable
            onPress={handleUpload}
            hitSlop={8}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnHalf,
              styles.actionBtnSecondary,
              pressed && styles.actionBtnPressed,
            ]}>
            <Text style={styles.actionLabelSecondary}>Upload</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  viewport: {
    flex: 1,
    minHeight: 0,
  },
  viewportInner: {
    flex: 1,
  },
  video: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000',
  },
  bottomStrip: {
    backgroundColor: '#1a1a1a',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#333',
    paddingTop: 8,
  },
  trimHint: {
    fontSize: 12,
    opacity: 0.75,
    paddingHorizontal: 16,
    marginBottom: 4,
    color: '#e0e0e0',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  actionBtn: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Each button takes half of the row after outer padding and the gap between them. */
  actionBtnHalf: {
    flex: 1,
    minWidth: 0,
  },
  actionBtnPrimary: {
    backgroundColor: '#007AFF',
  },
  actionBtnSecondary: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  actionBtnPressed: {
    opacity: 0.85,
  },
  actionLabelPrimary: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  actionLabelSecondary: {
    color: '#e8e8e8',
    fontSize: 17,
    fontWeight: '600',
  },
  linkLabel: {
    color: '#007AFF',
    fontSize: 17,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  backBtn: {
    padding: 12,
  },
  headerDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 5,
    marginRight: Platform.OS === 'ios' ? 4 : 8,
  },
  headerDeletePressed: {
    opacity: 0.35,
  },
  headerDeleteLabel: {
    color: '#FF3B30',
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 22,
    textAlign: 'center',
    ...Platform.select({
      android: {
        includeFontPadding: false,
        textAlignVertical: 'center',
      },
    }),
  },
});
