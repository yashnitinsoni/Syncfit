import { Stack } from 'expo-router';

export default function SetupLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
      <Stack.Screen name="metric-selection" options={{ gestureEnabled: false }} />
      <Stack.Screen name="how-it-works" options={{ gestureEnabled: false }} />
      <Stack.Screen name="generate-invite" options={{ gestureEnabled: false }} />
      <Stack.Screen name="waiting-for-partner" options={{ gestureEnabled: false }} />
      <Stack.Screen name="connected" options={{ gestureEnabled: false }} />
      <Stack.Screen name="relationship-setup" options={{ gestureEnabled: false }} />
      <Stack.Screen name="accept-invite" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
