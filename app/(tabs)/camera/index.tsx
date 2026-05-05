import FontAwesome from '@expo/vector-icons/FontAwesome';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { useIsFocused } from '@react-navigation/native';

import { addClip } from '@/lib/clipsStorage';
import { useNativeTabBarBottomInset } from '@/lib/nativeTabBarInset';

/** Extra space between shutter row and native tab bar (beyond safe/tab inset). */
const SHUTTER_TAB_GAP = 24;

export default function CameraScreen() {
  const router = useRouter();
  const tabBarInset = useNativeTabBarBottomInset();
  const isFocused = useIsFocused();
  const cameraRef = useRef<CameraView>(null);
  const recordingPromiseRef = useRef<Promise<{ uri: string } | undefined> | null>(null);

  const [camPerm, requestCam] = useCameraPermissions();
  const [micPerm, requestMic] = useMicrophonePermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);

  const openClips = useCallback(() => {
    router.push({ pathname: '/clips', params: { stackBackTitle: 'Camera' } });
  }, [router]);

  const onZoomPress = useCallback(() => {
    Alert.alert('Zoom', 'Zoom is not available yet.');
  }, []);

  const toggleRecord = useCallback(async () => {
    const cam = cameraRef.current;
    if (!cam || !cameraReady) return;

    if (!recording) {
      try {
        setRecording(true);
        recordingPromiseRef.current = cam.recordAsync();
      } catch (e) {
        setRecording(false);
        recordingPromiseRef.current = null;
        Alert.alert('Recording', e instanceof Error ? e.message : 'Could not start recording.');
      }
      return;
    }

    try {
      cam.stopRecording();
      const result = await recordingPromiseRef.current;
      recordingPromiseRef.current = null;
      setRecording(false);
      const uri = result?.uri;
      if (uri) {
        try {
          const saved = await addClip({
            originalUri: uri,
            trimStartMs: 0,
            trimEndMs: 0,
          });
          router.push({
            pathname: '/clip-edit',
            params: {
              uri: encodeURIComponent(saved.originalUri),
              clipId: saved.id,
            },
          });
        } catch (e) {
          Alert.alert('Save', e instanceof Error ? e.message : 'Could not save clip to device.');
        }
      } else {
        Alert.alert('Recording', 'No video was produced.');
      }
    } catch (e) {
      recordingPromiseRef.current = null;
      setRecording(false);
      Alert.alert('Recording', e instanceof Error ? e.message : 'Could not finish recording.');
    }
  }, [cameraReady, recording, router]);

  if (!camPerm || !micPerm) {
    return (
      <View style={styles.centered} pointerEvents="box-none">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!camPerm.granted || !micPerm.granted) {
    return (
      <View style={styles.centered} pointerEvents="box-none">
        <Text style={styles.permissionText}>Camera and microphone access are required to record.</Text>
        <Pressable
          style={styles.permissionBtn}
          onPress={async () => {
            await requestCam();
            await requestMic();
          }}>
          <Text style={styles.permissionBtnLabel}>Grant permissions</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root} pointerEvents="box-none">
      {isFocused ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          mode="video"
          pointerEvents="none"
          onCameraReady={() => setCameraReady(true)}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.cameraOff]} pointerEvents="none" />
      )}

      <View
        style={[styles.bottomBar, { paddingBottom: tabBarInset + SHUTTER_TAB_GAP }]}
        pointerEvents="box-none">
        <Pressable style={styles.sideButton} onPress={openClips} hitSlop={12}>
          <FontAwesome name="film" size={26} color="#fff" />
          <Text style={styles.sideLabel}>Clips</Text>
        </Pressable>

        <Pressable
          style={[styles.shutterOuter, recording && styles.shutterRecording]}
          onPress={toggleRecord}
          disabled={!cameraReady}>
          <View style={styles.shutterInner} />
        </Pressable>

        <Pressable style={styles.sideButton} onPress={onZoomPress} hitSlop={12}>
          <FontAwesome name="search-plus" size={26} color="#fff" />
          <Text style={styles.sideLabel}>Zoom</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraOff: {
    backgroundColor: '#111',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#000',
  },
  permissionText: {
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 16,
  },
  permissionBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionBtnLabel: {
    fontWeight: '600',
    fontSize: 16,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 28,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sideButton: {
    alignItems: 'center',
    width: 72,
    gap: 4,
  },
  sideLabel: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '500',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterRecording: {
    borderColor: '#ff3b30',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ff3b30',
  },
});
