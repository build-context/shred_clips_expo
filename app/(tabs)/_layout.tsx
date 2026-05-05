import FontAwesome from '@expo/vector-icons/FontAwesome';
import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import { DynamicColorIOS, Platform } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'light';

  const tint =
    Platform.OS === 'ios'
      ? DynamicColorIOS({
          light: Colors.light.tint,
          dark: Colors.dark.tint,
        })
      : Colors[scheme].tint;

  const labelStyle =
    Platform.OS === 'ios'
      ? {
          default: {
            color: DynamicColorIOS({
              light: 'rgba(60, 60, 67, 0.6)',
              dark: 'rgba(235, 235, 245, 0.6)',
            }),
          },
          selected: {
            color: DynamicColorIOS({
              light: '#000000',
              dark: '#ffffff',
            }),
          },
        }
      : undefined;

  const iconColor =
    Platform.OS === 'ios'
      ? {
          default: DynamicColorIOS({
            light: 'rgba(60, 60, 67, 0.6)',
            dark: 'rgba(235, 235, 245, 0.6)',
          }),
          selected: tint,
        }
      : undefined;

  return (
    <NativeTabs
      tintColor={tint}
      labelStyle={labelStyle}
      iconColor={iconColor}
      blurEffect={Platform.OS === 'ios' ? 'systemChromeMaterial' : undefined}
      minimizeBehavior={Platform.OS === 'ios' ? 'never' : undefined}
      backgroundColor={Platform.OS === 'ios' ? null : undefined}>
      <NativeTabs.Trigger name="feed">
        <Label>Clips</Label>
        <Icon
          sf={{ default: 'rectangle.stack', selected: 'rectangle.stack.fill' }}
          androidSrc={<VectorIcon family={FontAwesome} name="list-alt" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="camera">
        <Label>Camera</Label>
        <Icon
          sf={{ default: 'camera', selected: 'camera.fill' }}
          androidSrc={<VectorIcon family={FontAwesome} name="camera" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <Label>Settings</Label>
        <Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          androidSrc={<VectorIcon family={FontAwesome} name="cog" />}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
