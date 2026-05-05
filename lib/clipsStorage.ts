import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
} from 'expo-file-system/legacy';

const CLIPS_KEY = '@shred_clips/clips_v1';

function clipsDir(): string {
  const base = documentDirectory;
  if (!base) throw new Error('Document directory is not available.');
  return `${base}clips/`;
}

export type ClipRecord = {
  id: string;
  originalUri: string;
  trimStartMs: number;
  trimEndMs: number;
  /** Full source length when known (e.g. after editor load); used when trim is still 0/0. */
  sourceDurationMs?: number;
  createdAt: number;
};

async function ensureClipsDir(): Promise<void> {
  const dir = clipsDir();
  const info = await getInfoAsync(dir);
  if (!info.exists) {
    await makeDirectoryAsync(dir, { intermediates: true });
  }
}

function extensionFromUri(uri: string): string {
  const path = (uri.split('?')[0] ?? uri).split('#')[0];
  const match = /\.([a-zA-Z0-9]{1,8})$/.exec(path);
  return match ? match[1] : 'mp4';
}

export async function listClips(): Promise<ClipRecord[]> {
  const raw = await AsyncStorage.getItem(CLIPS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ClipRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addClip(record: Omit<ClipRecord, 'id' | 'createdAt'> & { id?: string }): Promise<ClipRecord> {
  await ensureClipsDir();
  const id = record.id ?? `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const ext = extensionFromUri(record.originalUri);
  const dest = `${clipsDir()}${id}.${ext}`;

  await copyAsync({ from: record.originalUri, to: dest });

  const full: ClipRecord = {
    id,
    originalUri: dest,
    trimStartMs: record.trimStartMs,
    trimEndMs: record.trimEndMs,
    createdAt: Date.now(),
    ...(record.sourceDurationMs != null ? { sourceDurationMs: record.sourceDurationMs } : {}),
  };

  const existing = await listClips();
  existing.unshift(full);
  await AsyncStorage.setItem(CLIPS_KEY, JSON.stringify(existing));
  return full;
}

/** trimStartMs === 0 && trimEndMs === 0 means “full source”; set real values after optional trim in the editor. */
export async function getClipById(id: string): Promise<ClipRecord | null> {
  const clips = await listClips();
  return clips.find((c) => c.id === id) ?? null;
}

export async function updateClipTrim(
  id: string,
  patch: Partial<Pick<ClipRecord, 'trimStartMs' | 'trimEndMs' | 'sourceDurationMs'>>,
): Promise<void> {
  const clips = await listClips();
  const idx = clips.findIndex((c) => c.id === id);
  if (idx === -1) {
    throw new Error('Clip not found.');
  }
  clips[idx] = { ...clips[idx], ...patch };
  await AsyncStorage.setItem(CLIPS_KEY, JSON.stringify(clips));
}

/** Removes the clip from storage and deletes its copied video file when present. */
export async function deleteClipById(id: string): Promise<void> {
  const clips = await listClips();
  const idx = clips.findIndex((c) => c.id === id);
  if (idx === -1) {
    throw new Error('Clip not found.');
  }
  const [removed] = clips.splice(idx, 1);
  await AsyncStorage.setItem(CLIPS_KEY, JSON.stringify(clips));
  const fileUri = removed.originalUri;
  try {
    const info = await getInfoAsync(fileUri);
    if (info.exists) {
      await deleteAsync(fileUri, { idempotent: true });
    }
  } catch {
    /* metadata already removed; ignore file cleanup errors */
  }
}

/** Length of the selected segment in ms (trim end − start), or full source if trim not set yet. */
export function trimSegmentLengthMs(item: ClipRecord): number {
  if (item.trimEndMs > item.trimStartMs) {
    return item.trimEndMs - item.trimStartMs;
  }
  const d = item.sourceDurationMs;
  return typeof d === 'number' && d > 0 ? d : 0;
}
