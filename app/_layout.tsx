import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isAndroid = Platform.OS === 'android';

  const [fontsLoaded] = useFonts(
    isAndroid
      ? {
          'Inter-Regular': Inter_400Regular,
          'Inter-Medium': Inter_500Medium,
          'Inter-SemiBold': Inter_600SemiBold,
          'Inter-Bold': Inter_700Bold,
        }
      : {}
  );

  useEffect(() => {
    if (fontsLoaded || !isAndroid) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (isAndroid && !fontsLoaded) return null;

  return (
    <KeyboardProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </KeyboardProvider>
  );
}
