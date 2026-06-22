import { Platform } from 'react-native';

// On iOS, fontFamily: undefined = SF Pro (system default).
// On Android, we load Inter via expo-google-fonts in _layout.tsx.
export const Fonts = {
  regular:  Platform.OS === 'android' ? 'Inter-Regular'  : undefined,
  medium:   Platform.OS === 'android' ? 'Inter-Medium'   : undefined,
  semiBold: Platform.OS === 'android' ? 'Inter-SemiBold' : undefined,
  bold:     Platform.OS === 'android' ? 'Inter-Bold'     : undefined,
} as const;
