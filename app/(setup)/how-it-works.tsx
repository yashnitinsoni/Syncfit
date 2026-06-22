import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="hiwOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="hiwPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.04" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.01" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.3} cy={height * 0.45} rx={width * 0.55} ry={height * 0.35} fill="url(#hiwOrange)" />
      <Ellipse cx={width * 0.7} cy={height * 0.55} rx={width * 0.55} ry={height * 0.35} fill="url(#hiwPurple)" />
    </Svg>
  );
}

const INFO_CARDS = [
  {
    title: 'Your Streak',
    color: '#F97316',
    borderColor: '#7a3a10',
    bgColor: '#1a0d00',
    body: 'Hit the gym and log your diet 5 days a week. Miss your week and it resets Sunday night.',
  },
  {
    title: 'Their Streak',
    color: '#6366F1',
    borderColor: '#2d2f5e',
    bgColor: '#0e0f1f',
    body: 'Entirely theirs. You can nudge but you can never break it.',
  },
  {
    title: 'Together',
    color: '#F97316',
    borderColor: '#7a3a10',
    bgColor: '#1a0d00',
    body: 'Grows every day you both log. Only resets if you both have a bad week.',
  },
];

export default function HowItWorksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { preloadedCode } = useLocalSearchParams<{ preloadedCode: string }>();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      {/* Header */}
      <View style={styles.logoRow}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.backBtn}>←</Text>
        </TouchableOpacity>
        <SyncfitMark width={22} height={22} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      {/* Heading */}
      <Text style={styles.heading}>How it works</Text>
      <Text style={styles.subheading}>Built for two. Powered by consistency.</Text>

      {/* Cards */}
      <View style={styles.cardsWrapper}>
        {INFO_CARDS.map((card) => (
          <View
            key={card.title}
            style={[styles.card, { backgroundColor: card.bgColor, borderColor: card.borderColor }]}
          >
            <Text style={[styles.cardTitle, { color: card.color }]}>{card.title}</Text>
            <Text style={styles.cardBody}>{card.body}</Text>
          </View>
        ))}
      </View>

      {/* Spacer */}
      <View style={{ flex: 1 }} />

      {/* CTA */}
      <TouchableOpacity
        style={styles.primaryButton}
        activeOpacity={0.85}
        onPress={async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) await AsyncStorage.setItem(`syncfit_how_it_works_seen_${user.id}`, '1');

          // Check if user is already paired — User 2 gets here with a preloadedCode
          // from metric-selection, but should NOT go to generate-invite if already paired.
          if (user) {
            const { data: pair } = await supabase
              .from('pairs')
              .select('id, user1_id')
              .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
              .eq('status', 'active')
              .maybeSingle();

            if (pair) {
              // Already paired — show connected celebration once if User 2, then dashboard
              if (pair.user1_id !== user.id) {
                const celebrationKey = `syncfit_connected_seen_${user.id}`;
                const seen = await AsyncStorage.getItem(celebrationKey);
                if (!seen) {
                  await AsyncStorage.setItem(celebrationKey, '1');
                  router.replace('/(setup)/connected' as any);
                  return;
                }
              }
              router.replace('/(app)/dashboard' as any);
              return;
            }
          }

          // Not yet paired — User 1 flow
          if (preloadedCode) {
            router.replace(`/(setup)/generate-invite?preloadedCode=${preloadedCode}` as any);
            return;
          }

          router.replace('/(app)/dashboard' as any);
        }}
      >
        <Text style={styles.primaryButtonText}>Got it, let's go</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    paddingHorizontal: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 32,
  },
  backBtn: {
    fontSize: 20,
    color: '#6b7280',
    marginRight: 4,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  brandWhite: { color: '#fff' },
  brandOrange: { color: '#F97316' },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 6,
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    lineHeight: 22,
    marginBottom: 32,
    fontFamily: Fonts.regular,
  },
  cardsWrapper: {
    gap: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    fontFamily: Fonts.bold,
  },
  cardBody: {
    fontSize: 14,
    color: '#8e8e93',
    lineHeight: 22,
    fontFamily: Fonts.regular,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
