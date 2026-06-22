import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import SyncfitMark from '../assets/icons/syncfit-mark.svg';
import { Fonts } from '../constants/fonts';

const LOGO_SIZE = 108;
const LOGO_GLOW_SIZE = 400;
const LOGO_GLOW_CENTER = LOGO_GLOW_SIZE / 2;

function ScreenBackground() {
  const { width, height } = useWindowDimensions();

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="bgOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="bgPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.04" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.01" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse
        cx={width * 0.35}
        cy={height * 0.42}
        rx={width * 0.36}
        ry={height * 0.28}
        fill="url(#bgOrange)"
      />
      <Ellipse
        cx={width * 0.65}
        cy={height * 0.42}
        rx={width * 0.36}
        ry={height * 0.28}
        fill="url(#bgPurple)"
      />
    </Svg>
  );
}

function LogoMark() {
  return (
    <View style={styles.logoGlowWrap}>
      <Svg
        width={LOGO_GLOW_SIZE}
        height={LOGO_GLOW_SIZE}
        style={styles.logoGlowSvg}
        pointerEvents="none"
        viewBox={`0 0 ${LOGO_GLOW_SIZE} ${LOGO_GLOW_SIZE}`}
      >
        <Defs>
          <RadialGradient id="logoOrange" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F97316" stopOpacity="0.20" />
            <Stop offset="0.3" stopColor="#F97316" stopOpacity="0.10" />
            <Stop offset="0.55" stopColor="#F97316" stopOpacity="0.04" />
            <Stop offset="0.8" stopColor="#F97316" stopOpacity="0.01" />
            <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="logoPurple" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#6366F1" stopOpacity="0.16" />
            <Stop offset="0.3" stopColor="#6366F1" stopOpacity="0.08" />
            <Stop offset="0.55" stopColor="#6366F1" stopOpacity="0.03" />
            <Stop offset="0.8" stopColor="#6366F1" stopOpacity="0.008" />
            <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={LOGO_GLOW_CENTER - 6} cy={LOGO_GLOW_CENTER} rx={195} ry={170} fill="url(#logoOrange)" />
        <Ellipse cx={LOGO_GLOW_CENTER + 6} cy={LOGO_GLOW_CENTER} rx={195} ry={170} fill="url(#logoPurple)" />
      </Svg>
      <View style={styles.logoMarkWrap}>
        <SyncfitMark width={LOGO_SIZE} height={LOGO_SIZE} />
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <ScreenBackground />

      <View style={styles.onboardSlide}>
        <View style={styles.onboardBrand}>
          <LogoMark />
          <Text style={styles.brandTitle}>
            <Text style={styles.brandWhite}>SYNC</Text>
            <Text style={styles.brandOrange}>fit</Text>
          </Text>
        </View>

        <Text style={styles.subtitle}>
          A tracker built for two. Your streak, their streak, one shared goal.
        </Text>
      </View>

      <View style={styles.onboardActions}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/(auth)/sign-up')}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryButtonText}>Get Started</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/(auth)/log-in')}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryButtonText}>I already have an account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'space-between',
  },
  onboardSlide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 40,
    zIndex: 1,
  },
  onboardBrand: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logoGlowWrap: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  logoGlowSvg: {
    position: 'absolute',
    top: -(LOGO_GLOW_SIZE - LOGO_SIZE) / 2,
    left: -(LOGO_GLOW_SIZE - LOGO_SIZE) / 2,
  },
  logoMarkWrap: {
    zIndex: 1,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '700',
    marginTop: 18,
    letterSpacing: -0.5,
    textAlign: 'center',
    fontFamily: Fonts.bold,
  },
  brandWhite: {
    color: '#fff',
  },
  brandOrange: {
    color: '#F97316',
  },
  subtitle: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 260,
    fontFamily: Fonts.regular,
  },
  onboardActions: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 10,
    zIndex: 1,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  secondaryButton: {
    backgroundColor: '#1B212A',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#242A33',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
});
