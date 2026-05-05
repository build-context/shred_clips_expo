import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import {
  Alert,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const EDGE_GAP = 20;
const BUTTONS_BOTTOM_EXTRA = 28;
const BG_URI =
  'https://images.unsplash.com/photo-1522056615691-da7b8106c665?auto=format&fit=crop&w=1200&q=80';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const dismissLogin = useCallback(() => {
    if (router.canDismiss()) {
      router.dismiss();
    } else {
      router.back();
    }
  }, [router]);

  const handleSocialLogin = useCallback(() => {
    Alert.alert('Login', 'You are signed in.', [
      { text: 'OK', onPress: dismissLogin },
    ]);
  }, [dismissLogin]);

  return (
    <View style={[styles.shell, { minHeight: windowHeight }]}>
      <StatusBar style="light" />
      <ImageBackground
        source={{ uri: BG_URI }}
        style={styles.bg}
        imageStyle={styles.bgImage}
        resizeMode="cover">
        <View style={styles.dim} pointerEvents="none" />
        <View style={styles.content}>
          <SafeAreaView
            style={[
              styles.safe,
              {
                paddingLeft: insets.left + EDGE_GAP,
                paddingRight: insets.right + EDGE_GAP,
              },
            ]}
            edges={['top']}>
            <View style={styles.titleWrap}>
              <Text style={styles.title}>
                Join the fastest growing action sports community!
              </Text>
            </View>
            <View style={styles.spacer} />
            <View
              style={[
                styles.buttons,
                {
                  paddingBottom: insets.bottom + EDGE_GAP + BUTTONS_BOTTOM_EXTRA,
                },
              ]}>
              <Pressable
                onPress={handleSocialLogin}
                style={({ pressed }) => [
                  styles.button,
                  styles.appleButton,
                  pressed && styles.buttonPressed,
                ]}>
                <FontAwesome name="apple" size={22} color="#fff" />
                <Text style={[styles.buttonLabel, styles.appleLabel]}>
                  Continue with Apple
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSocialLogin}
                style={({ pressed }) => [
                  styles.button,
                  styles.googleButton,
                  pressed && styles.buttonPressed,
                ]}>
                <FontAwesome name="google" size={20} color="#1f1f1f" />
                <Text style={[styles.buttonLabel, styles.googleLabel]}>
                  Continue with Google
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000',
  },
  bg: {
    flex: 1,
    width: '100%',
  },
  /** Ensures the inner Image scales to the ImageBackground frame (absoluteFill on ImageBackground can hide remote images on some layouts). */
  bgImage: {
    width: '100%',
    height: '100%',
  },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  content: {
    flex: 1,
  },
  safe: {
    flex: 1,
    paddingTop: 32,
  },
  spacer: {
    flex: 1,
    minHeight: 16,
  },
  titleWrap: {
    alignItems: 'center',
    paddingTop: 24,
  },
  title: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  buttons: {
    gap: 12,
    width: '100%',
  },
  button: {
    height: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  appleButton: {
    backgroundColor: '#000',
  },
  googleButton: {
    backgroundColor: '#fff',
  },
  buttonLabel: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  appleLabel: {
    color: '#fff',
  },
  googleLabel: {
    color: '#1f1f1f',
  },
});
