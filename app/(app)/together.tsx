import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';

export default function TogetherScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <SyncfitMark width={72} height={72} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>In progress</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a0a0f', alignItems: 'center', justifyContent: 'center', gap: 28 },
  badge: {
    borderWidth: 1.5,
    borderColor: '#7c3000',
    borderRadius: 100,
    paddingHorizontal: 28,
    paddingVertical: 12,
    backgroundColor: '#1a0d00',
  },
  badgeText: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
