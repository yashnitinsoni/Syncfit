import { Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import BottomTabBar from '../../components/BottomTabBar';

export default function AppLayout() {
  return (
    <View style={styles.root}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          gestureEnabled: true,
        }}
      >
        {/* Main tabs */}
        <Stack.Screen name="dashboard" options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name="checkin"   options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name="together"  options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name="calendar"  options={{ animation: 'none', gestureEnabled: false }} />
        <Stack.Screen name="history"   options={{ animation: 'none', gestureEnabled: false }} />

        {/* Sub-pages — slide in from right, swipe back to go back */}
        <Stack.Screen name="settings" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="change-email" />
        <Stack.Screen name="connected-apps" />
        <Stack.Screen name="leave-pair" />
        <Stack.Screen name="weight-log" />
        <Stack.Screen name="workout-types" />
        <Stack.Screen name="photo-comparison" />
      </Stack>

      {/* Single navbar overlay — floats above all screens */}
      <BottomTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
