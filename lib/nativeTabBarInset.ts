import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** UITabBar / Material bar row height (icons + labels), excluding home indicator. */
const TAB_STRIP = Platform.OS === 'ios' ? 52 : 56;

/**
 * Bottom inset so tab content clears the native tab bar. NativeTabs does not wire
 * `useBottomTabBarHeight()` from `@react-navigation/bottom-tabs`.
 */
export function useNativeTabBarBottomInset(): number {
  const insets = useSafeAreaInsets();
  if (Platform.OS === 'web') return 0;
  return TAB_STRIP + insets.bottom;
}
