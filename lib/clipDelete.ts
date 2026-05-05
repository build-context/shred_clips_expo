import { Alert } from 'react-native';

export const CLIP_DELETE_ALERT_TITLE = 'Delete clip';
export const CLIP_DELETE_ALERT_MESSAGE =
  'This clip will be removed from your device. This cannot be undone.';

type ConfirmDeleteClipOptions = {
  onConfirm: () => void | Promise<void>;
  /** Called if `onConfirm` throws (after the alert is dismissed). */
  onError?: (message: string) => void;
};

/**
 * Shows a destructive confirmation alert, then runs `onConfirm` when the user taps Delete.
 */
export function confirmDeleteClip({ onConfirm, onError }: ConfirmDeleteClipOptions): void {
  Alert.alert(CLIP_DELETE_ALERT_TITLE, CLIP_DELETE_ALERT_MESSAGE, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => {
        void (async () => {
          try {
            await onConfirm();
          } catch (e) {
            const message = e instanceof Error ? e.message : 'Could not delete clip.';
            if (onError) {
              onError(message);
            } else {
              Alert.alert('Delete', message);
            }
          }
        })();
      },
    },
  ]);
}
