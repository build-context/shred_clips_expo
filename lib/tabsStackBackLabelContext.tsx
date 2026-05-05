import { useSegments } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type TabsStackBackLabelContextValue = {
  /**
   * Title used for the `(tabs)` stack entry so iOS shows the right word on the back chevron
   * when a route is pushed above tabs (e.g. user profile). Must match the tab the user is on.
   */
  stackBackLabel: string;
  setStackBackLabel: (label: string) => void;
};

const TabsStackBackLabelContext = createContext<TabsStackBackLabelContextValue | null>(null);

/** Matches the default route `/(tabs)/feed` (see `app/index.tsx`). */
const DEFAULT_STACK_BACK_LABEL = 'Clips';

function stackBackLabelForTabSegment(tab: string | undefined): string | null {
  if (tab === 'feed') return 'Clips';
  if (tab === 'camera') return 'Camera';
  if (tab === 'settings') return 'Settings';
  return null;
}

/**
 * Keeps `stackBackLabel` aligned with the visible tab while inside `(tabs)`.
 * Pushed routes (e.g. `/user/...`) are not under `(tabs)` in segments, so the last tab label
 * stays in context — the back button then shows "Clips" when you opened a profile from Feed,
 * not the old default "Camera".
 */
function TabsStackBackLabelFromRoute() {
  const segments = useSegments();
  const { setStackBackLabel } = useTabsStackBackLabel();

  useLayoutEffect(() => {
    if (segments[0] !== '(tabs)') return;
    const label = stackBackLabelForTabSegment(segments[1]);
    if (label != null) setStackBackLabel(label);
  }, [segments, setStackBackLabel]);

  return null;
}

export function TabsStackBackLabelProvider({ children }: { children: ReactNode }) {
  const [stackBackLabel, setStackBackLabelState] = useState(DEFAULT_STACK_BACK_LABEL);
  const setStackBackLabel = useCallback((label: string) => {
    setStackBackLabelState(label.trim() || DEFAULT_STACK_BACK_LABEL);
  }, []);
  const value = useMemo(
    () => ({ stackBackLabel, setStackBackLabel }),
    [stackBackLabel, setStackBackLabel],
  );
  return (
    <TabsStackBackLabelContext.Provider value={value}>
      <TabsStackBackLabelFromRoute />
      {children}
    </TabsStackBackLabelContext.Provider>
  );
}

export function useTabsStackBackLabel() {
  const ctx = useContext(TabsStackBackLabelContext);
  if (!ctx) {
    throw new Error('useTabsStackBackLabel must be used within TabsStackBackLabelProvider');
  }
  return ctx;
}

export { DEFAULT_STACK_BACK_LABEL };
