import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';

/** Single screen — avoid a nested native stack here; it often lays out to 0 height inside a form sheet. */
export default function LoginLayout() {
  return (
    <View style={styles.fill}>
      <Slot />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    width: '100%',
  },
});
