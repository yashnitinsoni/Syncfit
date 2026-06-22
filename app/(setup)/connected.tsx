import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, LinearGradient, Stop, Ellipse, Circle } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';

// ── Background ───────────────────────────────────────────────────────────────
function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="bgOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.14" />
          <Stop offset="0.6" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="bgIndigo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.12" />
          <Stop offset="0.6" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.38} rx={width * 0.55} ry={height * 0.28} fill="url(#bgOrange)" />
      <Ellipse cx={width * 0.8} cy={height * 0.42} rx={width * 0.55} ry={height * 0.28} fill="url(#bgIndigo)" />
    </Svg>
  );
}


// ── Avatar ────────────────────────────────────────────────────────────────────
type UserInfo = { name: string; avatarUrl: string | null };

function Avatar({
  user,
  color,
  gradientId,
  scale,
  opacity,
}: {
  user: UserInfo | null;
  color: string;
  gradientId: string;
  scale: Animated.Value;
  opacity: Animated.Value;
}) {
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : '?';
  const SIZE = 100;

  return (
    <Animated.View style={[styles.avatarWrapper, { shadowColor: color, transform: [{ scale }], opacity }]}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="1" />
            <Stop offset="1" stopColor={color} stopOpacity="0.7" />
          </LinearGradient>
        </Defs>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2} fill={`url(#${gradientId})`} />
      </Svg>
      {user?.avatarUrl ? (
        <Image
          source={{ uri: user.avatarUrl }}
          style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2 }}
          resizeMode="cover"
        />
      ) : (
        <Text style={styles.avatarInitial}>{initial}</Text>
      )}
    </Animated.View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────
export default function ConnectedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [me, setMe] = useState<UserInfo | null>(null);
  const [partner, setPartner] = useState<UserInfo | null>(null);

  const leftScale    = useRef(new Animated.Value(0)).current;
  const rightScale   = useRef(new Animated.Value(0)).current;
  const leftOpacity  = useRef(new Animated.Value(0)).current;
  const rightOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale   = useRef(new Animated.Value(0)).current;
  const textOpacity  = useRef(new Animated.Value(0)).current;
  const textY        = useRef(new Animated.Value(16)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // Both avatars appear at the same time
      Animated.parallel([
        Animated.spring(leftScale,    { toValue: 1, tension: 65, friction: 7, useNativeDriver: true }),
        Animated.spring(rightScale,   { toValue: 1, tension: 65, friction: 7, useNativeDriver: true }),
        Animated.timing(leftOpacity,  { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(rightOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]),
      // Chain badge pops in
      Animated.delay(150),
      Animated.spring(badgeScale, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true }),
      // Text slides up
      Animated.delay(100),
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(textY,       { toValue: 0, duration: 400, useNativeDriver: true }),
      ]),
      // Button fades in
      Animated.timing(buttonOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: myData } = await supabase
        .from('users')
        .select('name, avatar_url')
        .eq('id', user.id)
        .maybeSingle();

      if (myData) {
        setMe({ name: myData.name || '', avatarUrl: myData.avatar_url || user.user_metadata?.avatar_url || null });
      }

      const { data: pair } = await supabase
        .from('pairs')
        .select('user1_id, user2_id')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .maybeSingle();

      if (pair) {
        const partnerId = pair.user1_id === user.id ? pair.user2_id : pair.user1_id;
        const { data: partnerData } = await supabase
          .from('users')
          .select('name, avatar_url')
          .eq('id', partnerId)
          .maybeSingle();

        if (partnerData) {
          setPartner({ name: partnerData.name || '', avatarUrl: partnerData.avatar_url || null });
        }
      }
    };

    fetchUsers();
  }, []);


  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      <View style={styles.logoRow}>
        <SyncfitMark width={22} height={22} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      <View style={styles.content}>
        {/* Duo row */}
        <View style={styles.duoRow}>
          <View style={styles.personCol}>
            <Avatar user={me} color="#F97316" gradientId="og" scale={leftScale} opacity={leftOpacity} />
            <Animated.Text style={[styles.personName, { color: '#F97316', opacity: leftOpacity }]} numberOfLines={1}>
              {me?.name || 'You'}
            </Animated.Text>
          </View>

          {/* Chain badge */}
          <Animated.View style={[styles.connectorWrap, { transform: [{ scale: badgeScale }] }]}>
            <View style={styles.connectorBadge}>
              <Text style={styles.connectorEmoji}>🤝</Text>
            </View>
          </Animated.View>

          <View style={styles.personCol}>
            <Avatar user={partner} color="#6366F1" gradientId="ig" scale={rightScale} opacity={rightOpacity} />
            <Animated.Text style={[styles.personName, { color: '#6366F1', opacity: rightOpacity }]} numberOfLines={1}>
              {partner?.name || 'Partner'}
            </Animated.Text>
          </View>
        </View>

        {/* Text */}
        <Animated.View style={[styles.textBlock, { opacity: textOpacity, transform: [{ translateY: textY }] }]}>
          <Text style={styles.tag}>ACCOUNTABILITY PARTNER SET</Text>
          <Text style={styles.title}>Your pair is ready.</Text>
          <Text style={styles.subtitle}>
            Push each other.{'\n'}Show up every day.
          </Text>
        </Animated.View>
      </View>

      <Animated.View style={{ opacity: buttonOpacity }}>
        <TouchableOpacity
          style={styles.continueButton}
          activeOpacity={0.85}
          onPress={() => router.replace('/(app)/dashboard' as any)}
        >
          <Text style={styles.continueButtonText}>Let's go</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08080f',
    paddingHorizontal: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  brandWhite: { color: '#fff' },
  brandOrange: { color: '#F97316' },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 48,
  },
  duoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personCol: {
    alignItems: 'center',
    gap: 12,
    width: 110,
  },
  avatarWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  avatarInitial: {
    fontSize: 40,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
    position: 'absolute',
  },
  personName: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  connectorWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    marginBottom: 28,
  },
  connectorBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a2e',
    borderWidth: 1,
    borderColor: '#2e2e4a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorEmoji: {
    fontSize: 16,
  },
  textBlock: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  tag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F97316',
    letterSpacing: 2,
    fontFamily: Fonts.semiBold,
    opacity: 0.8,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: Fonts.regular,
  },
  continueButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
