import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { TabsStackBackLabelProvider, useTabsStackBackLabel } from '@/lib/tabsStackBackLabelContext';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <TabsStackBackLabelProvider>
        <RootStack />
      </TabsStackBackLabelProvider>
    </ThemeProvider>
  );
}

function RootStack() {
  const { stackBackLabel } = useTabsStackBackLabel();

  return (
    <Stack>
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          /** iOS back label on screens pushed above tabs (e.g. Clips). */
          title: stackBackLabel,
          headerBackTitle: stackBackLabel,
        }}
      />
      <Stack.Screen
        name="user/[userId]"
        options={{
          /** Hoisted to root stack with clips — `index.tsx` maps to this screen name. */
          headerShown: true,
          title: 'Profile',
        }}
      />
      <Stack.Screen
        name="user/[userId]/feed"
        options={{
          headerShown: true,
          title: 'Clips',
        }}
      />
      <Stack.Screen
        name="clips"
        options={{
          title: 'Clips',
          /** Back label when Clip edit is shown. */
          headerBackTitle: 'Clips',
        }}
      />
      <Stack.Screen
        name="clip-edit"
        options={{
          title: 'Edit clip',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="login"
        options={{
          presentation: 'formSheet',
          headerShown: false,
          sheetGrabberVisible: true,
          sheetAllowedDetents: [1.0],
          sheetInitialDetentIndex: 'last',
          sheetCornerRadius: 24,
          contentStyle: { flex: 1, backgroundColor: '#000' },
        }}
      />
    </Stack>
  );
}
