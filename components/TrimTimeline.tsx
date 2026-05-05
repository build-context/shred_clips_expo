import * as VideoThumbnails from 'expo-video-thumbnails';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const MIN_GAP_MS = 100;
const HANDLE_WIDTH = 44;
const PLAYHEAD_HIT_WIDTH = 44;
const PLAYHEAD_LINE_WIDTH = 3;
/** Total vertical space for the filmstrip + handle overlap */
const TRACK_BLOCK_HEIGHT = 72;
const FILMSTRIP_TOP = 10;
const FILMSTRIP_HEIGHT = 48;

type DragKind = 'start' | 'end';

export type TrimTimelineProps = {
  videoUri: string;
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  playbackMs: number;
  onTrimStartChange: (ms: number) => void;
  onTrimEndChange: (ms: number) => void;
  onDragStateChange: (dragging: false | DragKind) => void;
  onPreviewMs: (ms: number) => void;
  onPlayheadSeek: (ms: number) => void;
  onPlayheadScrubStart: () => void;
  onPlayheadScrubEnd: () => void;
};

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function tileCountForWidth(widthPx: number): number {
  if (widthPx < 40) return 0;
  return Math.max(6, Math.min(26, Math.round(widthPx / 36)));
}

export function TrimTimeline({
  videoUri,
  durationMs,
  trimStartMs,
  trimEndMs,
  playbackMs,
  onTrimStartChange,
  onTrimEndChange,
  onDragStateChange,
  onPreviewMs,
  onPlayheadSeek,
  onPlayheadScrubStart,
  onPlayheadScrubEnd,
}: TrimTimelineProps) {
  const [trackW, setTrackW] = useState(0);
  const [filmstripUris, setFilmstripUris] = useState<(string | null)[]>([]);
  const [playheadLocalMs, setPlayheadLocalMs] = useState<number | null>(null);
  const lastPreviewRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const playbackMsRef = useRef(playbackMs);
  playbackMsRef.current = playbackMs;
  const grantPlayheadMsRef = useRef(0);

  const schedulePreview = useCallback(
    (ms: number) => {
      const rounded = Math.round(ms / 33) * 33;
      if (rounded === lastPreviewRef.current) return;
      lastPreviewRef.current = rounded;
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        onPreviewMs(rounded);
      });
    },
    [onPreviewMs],
  );

  const trimRef = useRef({ start: trimStartMs, end: trimEndMs, duration: durationMs, width: trackW });
  trimRef.current = { start: trimStartMs, end: trimEndMs, duration: durationMs, width: trackW };

  const grantRef = useRef({ start: 0, end: 0 });

  const makeResponder = useCallback(
    (kind: DragKind) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          const { start, end } = trimRef.current;
          grantRef.current = { start, end };
          onDragStateChange(kind);
        },
        onPanResponderMove: (_, g) => {
          const { width, duration } = trimRef.current;
          if (width <= 0 || duration <= 0) return;
          const dMs = (g.dx / width) * duration;

          if (kind === 'start') {
            const next = clamp(
              grantRef.current.start + dMs,
              0,
              grantRef.current.end - MIN_GAP_MS,
            );
            onTrimStartChange(next);
            schedulePreview(next);
          } else {
            const next = clamp(
              grantRef.current.end + dMs,
              grantRef.current.start + MIN_GAP_MS,
              duration,
            );
            onTrimEndChange(next);
            schedulePreview(next);
          }
        },
        onPanResponderRelease: () => {
          onDragStateChange(false);
        },
        onPanResponderTerminate: () => {
          onDragStateChange(false);
        },
      }),
    [onDragStateChange, onTrimEndChange, onTrimStartChange, schedulePreview],
  );

  const startPan = useMemo(() => makeResponder('start'), [makeResponder]);
  const endPan = useMemo(() => makeResponder('end'), [makeResponder]);

  const playheadPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          const ms = clamp(playbackMsRef.current, 0, Math.max(0, durationMs));
          grantPlayheadMsRef.current = ms;
          setPlayheadLocalMs(ms);
          onPlayheadScrubStart();
          onPlayheadSeek(ms);
        },
        onPanResponderMove: (_, g) => {
          const { width, duration } = trimRef.current;
          if (width <= 0 || duration <= 0) return;
          const dMs = (g.dx / width) * duration;
          const next = clamp(grantPlayheadMsRef.current + dMs, 0, duration);
          setPlayheadLocalMs(next);
          onPlayheadSeek(next);
        },
        onPanResponderRelease: () => {
          setPlayheadLocalMs(null);
          onPlayheadScrubEnd();
        },
        onPanResponderTerminate: () => {
          setPlayheadLocalMs(null);
          onPlayheadScrubEnd();
        },
      }),
    [durationMs, onPlayheadSeek, onPlayheadScrubStart, onPlayheadScrubEnd],
  );

  const onTrackLayout = useCallback((e: LayoutChangeEvent) => {
    setTrackW(e.nativeEvent.layout.width);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const dur = durationMs;
    /** Editor keeps duration at 1 until onLoad; skip thumbnail work until we have a real length. */
    if (!videoUri || dur < 2) {
      setFilmstripUris([]);
      return;
    }
    /** Before onLayout, trackW is 0 — still generate tiles so the strip fills as soon as width is known. */
    const widthForTiles = Math.max(trackW, 48);
    const n = tileCountForWidth(widthForTiles);
    if (n < 1) {
      setFilmstripUris([]);
      return;
    }

    const times: number[] = Array.from({ length: n }, (_, i) => {
      const t = Math.floor(((i + 0.5) / n) * dur);
      return clamp(t, 0, Math.max(0, dur - 1));
    });

    setFilmstripUris(Array.from({ length: n }, () => null));

    (async () => {
      const out: string[] = [];
      for (let i = 0; i < n; i++) {
        if (cancelled) return;
        try {
          const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
            time: times[i],
            quality: 0.42,
          });
          out[i] = uri;
        } catch {
          out[i] = '';
        }
        if (!cancelled) {
          setFilmstripUris((prev) => {
            const next = prev.length === n ? [...prev] : Array.from({ length: n }, () => null);
            next[i] = out[i] || null;
            return next;
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [videoUri, durationMs, trackW]);

  const safeDur = Math.max(durationMs, 1);
  const w = Math.max(trackW, 1);
  const startX = (trimStartMs / safeDur) * w;
  const endX = (trimEndMs / safeDur) * w;
  const leftW = Math.max(0, startX);
  const midW = Math.max(0, endX - startX);
  const rightW = Math.max(0, w - endX);

  const displayPlaybackMs = playheadLocalMs ?? playbackMs;
  const playheadX = (clamp(displayPlaybackMs, 0, Math.max(0, durationMs)) / safeDur) * w;

  const tilesReady = filmstripUris.length > 0;

  return (
    <View style={styles.wrap}>
      <Text style={styles.times}>
        {(displayPlaybackMs / 1000).toFixed(2)}s · {(trimStartMs / 1000).toFixed(2)}s — {(trimEndMs / 1000).toFixed(2)}s /{' '}
        {(durationMs / 1000).toFixed(2)}s
      </Text>
      <View style={styles.trackOuter} onLayout={onTrackLayout}>
        {/* Filmstrip (preview frames) */}
        <View style={styles.filmstrip} pointerEvents="none">
          {tilesReady ? (
            <View style={styles.filmstripRow}>
              {filmstripUris.map((u, i) => (
                <View key={`tile-${i}`} style={styles.tile}>
                  {u ? (
                    <Image source={{ uri: u }} style={styles.tileImage} resizeMode="cover" />
                  ) : (
                    <View style={[styles.tileImage, styles.tilePlaceholder]} />
                  )}
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.filmstripRow, styles.tilePlaceholder]} />
          )}
        </View>

        {/* Out-of-range dimming (editor-style) */}
        <View
          pointerEvents="none"
          style={[
            styles.overlayDim,
            { left: 0, width: leftW, top: FILMSTRIP_TOP, height: FILMSTRIP_HEIGHT },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.overlayDim,
            { left: endX, width: rightW, top: FILMSTRIP_TOP, height: FILMSTRIP_HEIGHT },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.selectionOutline,
            {
              left: startX,
              width: midW,
              top: FILMSTRIP_TOP,
              height: FILMSTRIP_HEIGHT,
            },
          ]}
        />

        <View
          style={[
            styles.handle,
            { zIndex: 6, transform: [{ translateX: startX - HANDLE_WIDTH / 2 }] },
          ]}
          {...startPan.panHandlers}>
          <View style={styles.handleGrip} />
        </View>
        <View
          style={[
            styles.handle,
            { zIndex: 6, transform: [{ translateX: endX - HANDLE_WIDTH / 2 }] },
          ]}
          {...endPan.panHandlers}>
          <View style={styles.handleGrip} />
        </View>

        <View
          style={[
            styles.playheadHit,
            { zIndex: 5, transform: [{ translateX: playheadX - PLAYHEAD_HIT_WIDTH / 2 }] },
          ]}
          {...playheadPan.panHandlers}>
          <View style={styles.playheadLine} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  times: {
    fontSize: 12,
    opacity: 0.75,
    marginBottom: 8,
    textAlign: 'center',
    color: '#e0e0e0',
  },
  trackOuter: {
    height: TRACK_BLOCK_HEIGHT,
    position: 'relative',
  },
  filmstrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: FILMSTRIP_TOP,
    height: FILMSTRIP_HEIGHT,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#2a2a2a',
  },
  filmstripRow: {
    flex: 1,
    flexDirection: 'row',
  },
  tile: {
    flex: 1,
    minWidth: 0,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tilePlaceholder: {
    backgroundColor: '#3d3d3d',
  },
  overlayDim: {
    position: 'absolute',
    zIndex: 2,
    backgroundColor: 'rgba(0,0,0,0.58)',
  },
  selectionOutline: {
    position: 'absolute',
    zIndex: 3,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: 4,
    backgroundColor: 'transparent',
  },
  handle: {
    position: 'absolute',
    top: 0,
    width: HANDLE_WIDTH,
    height: TRACK_BLOCK_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleGrip: {
    width: 6,
    height: 32,
    borderRadius: 3,
    backgroundColor: '#fff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  playheadHit: {
    position: 'absolute',
    top: 0,
    width: PLAYHEAD_HIT_WIDTH,
    height: TRACK_BLOCK_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playheadLine: {
    width: PLAYHEAD_LINE_WIDTH,
    height: TRACK_BLOCK_HEIGHT,
    borderRadius: 1.5,
    backgroundColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 2,
  },
});
