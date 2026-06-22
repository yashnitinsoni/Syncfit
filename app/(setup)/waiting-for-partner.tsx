import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse, Circle } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';

const formatTimer = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

function ScreenBackground({ variant }: { variant: 'waiting' | 'connected' | 'expired' }) {
  const { width, height } = useWindowDimensions();
  const orangeOpacity = variant === 'connected' ? 0.08 : 0.10;
  const purpleOpacity = variant === 'expired' ? 0.04 : 0.08;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="wpOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity={orangeOpacity} />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity={orangeOpacity * 0.4} />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="wpPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity={purpleOpacity} />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity={purpleOpacity * 0.4} />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.5} cy={height * 0.35} rx={width * 0.6} ry={height * 0.28} fill="url(#wpOrange)" />
      <Ellipse cx={width * 0.5} cy={height * 0.55} rx={width * 0.6} ry={height * 0.28} fill="url(#wpPurple)" />
    </Svg>
  );
}

export default function WaitingForPartnerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [countdown, setCountdown] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [state, setState] = useState<'waiting' | 'relationship' | 'connected' | 'expired'>('waiting');
  const [relationship, setRelationship] = useState<string | null>(null);
  const [relationshipError, setRelationshipError] = useState(false);
  const [savingRelationship, setSavingRelationship] = useState(false);
  const [pairId, setPairId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState<string | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    let realtimeSub: ReturnType<typeof supabase.channel> | null = null;

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/(auth)/log-in'); return; }

      // Get active invite code to read real expiry
      const { data: invite } = await supabase
        .from('invite_codes')
        .select('expires_at')
        .eq('created_by', user.id)
        .is('used_at', null)
        .eq('is_revoked', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!invite) {
        setState('expired');
        return;
      }

      // Start real countdown from expires_at
      const tick = () => {
        const secsLeft = Math.max(0, Math.floor((new Date(invite.expires_at).getTime() - Date.now()) / 1000));
        setCountdown(secsLeft);
        if (secsLeft <= 0) {
          clearInterval(countdownRef.current!);
          setState('expired');
        }
      };
      tick();
      countdownRef.current = setInterval(tick, 1000);

      // Helper: given a pair row, go to relationship screen or skip to connected
      const handlePairFound = async (id: string, relationshipType: string | null, user2Id?: string) => {
        clearInterval(countdownRef.current!);
        clearInterval(pollRef.current!);
        setPairId(id);

        // Fetch partner's name from users table
        if (user2Id) {
          try {
            const { data: partnerData } = await supabase
              .from('users')
              .select('name')
              .eq('id', user2Id)
              .maybeSingle();
            if (partnerData?.name) setPartnerName(partnerData.name);
          } catch {}
        }

        if (relationshipType) {
          setState('connected');
        } else {
          setState('relationship');
        }
      };

      // Check immediately if pair already exists (User 2 may have already joined)
      const { data: existingPair } = await supabase
        .from('pairs')
        .select('id, relationship_type, user2_id')
        .eq('user1_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (existingPair) {
        handlePairFound(existingPair.id, existingPair.relationship_type, existingPair.user2_id);
        return;
      }

      // Real-time subscription on pairs table
      realtimeSub = supabase
        .channel(`pairs-watch-${Date.now()}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'pairs',
            filter: `user1_id=eq.${user.id}`,
          },
          (payload: any) => {
            handlePairFound(payload.new?.id ?? null, payload.new?.relationship_type ?? null, payload.new?.user2_id ?? null);
          }
        )
        .subscribe();

      // Polling fallback every 5 seconds in case realtime misses the event
      pollRef.current = setInterval(async () => {
        const { data: poll } = await supabase
          .from('pairs')
          .select('id, relationship_type, user2_id')
          .eq('user1_id', user.id)
          .eq('status', 'active')
          .maybeSingle();
        if (poll) {
          clearInterval(pollRef.current!);
          handlePairFound(poll.id, poll.relationship_type, poll.user2_id);
        }
      }, 5000);
    };

    init();

    return () => {
      clearInterval(countdownRef.current!);
      clearInterval(pollRef.current!);
      if (realtimeSub) supabase.removeChannel(realtimeSub);
    };
  }, []);

  const handleSaveRelationship = async () => {
    if (!relationship) { setRelationshipError(true); return; }
    setSavingRelationship(true);
    try {
      if (pairId) {
        await supabase.from('pairs').update({ relationship_type: relationship }).eq('id', pairId);
      }
      router.replace('/(setup)/connected' as any);
    } catch {
      setRelationshipError(true);
    } finally {
      setSavingRelationship(false);
    }
  };

  // — RELATIONSHIP STATE —
  if (state === 'relationship') {
    const RELATIONSHIP_OPTIONS = ['Partner', 'Friend', 'Family', 'Other'];
    return (
      <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <ScreenBackground variant="connected" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={styles.connectedEmoji}>🎉</Text>
          <Text style={styles.connectedTitle}>{partnerName ? `${partnerName} joined!` : 'They joined!'}</Text>
          <Text style={styles.connectedSubtitle}>{partnerName ? `Who is ${partnerName} to you?` : 'Who are they to you?'}</Text>

          <View style={styles.relationshipRow}>
            {RELATIONSHIP_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.relChip, relationship === opt && styles.relChipActive, relationshipError && !relationship && styles.relChipError]}
                activeOpacity={0.8}
                onPress={() => { setRelationship(opt); setRelationshipError(false); }}
              >
                <Text style={[styles.relChipText, relationship === opt && styles.relChipTextActive]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {relationshipError && <Text style={styles.errorText}>Please select one to continue</Text>}
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, (!relationship || savingRelationship) && { opacity: 0.5 }]}
          activeOpacity={0.85}
          onPress={handleSaveRelationship}
          disabled={!relationship || savingRelationship}
        >
          {savingRelationship
            ? <Text style={styles.primaryButtonText}>Saving...</Text>
            : <Text style={styles.primaryButtonText}>Continue</Text>
          }
        </TouchableOpacity>
      </View>
    );
  }

  // — WAITING STATE —
  if (state === 'waiting') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <ScreenBackground variant="waiting" />

        <View style={styles.logoRow}>
          <SyncfitMark width={22} height={22} />
          <Text style={styles.brandTitle}>
            <Text style={styles.brandWhite}>SYNC</Text>
            <Text style={styles.brandOrange}>fit</Text>
          </Text>
        </View>

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {/* Animated logo glow */}
          <Animated.View style={[styles.glowWrap, { transform: [{ scale: pulseAnim }] }]}>
            <Svg width={180} height={180} viewBox="0 0 180 180">
              <Defs>
                <RadialGradient id="glowRing" cx="50%" cy="50%" r="50%">
                  <Stop offset="0.5" stopColor="#F97316" stopOpacity="0" />
                  <Stop offset="0.72" stopColor="#F97316" stopOpacity="0.18" />
                  <Stop offset="0.85" stopColor="#F97316" stopOpacity="0.08" />
                  <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="glowInner" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#6366F1" stopOpacity="0.20" />
                  <Stop offset="0.6" stopColor="#6366F1" stopOpacity="0.08" />
                  <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Ellipse cx="90" cy="90" rx="90" ry="90" fill="url(#glowRing)" />
              <Ellipse cx="90" cy="90" rx="55" ry="55" fill="url(#glowInner)" />
              <Circle cx="90" cy="90" r="58" fill="none" stroke="#F97316" strokeWidth="1.5" strokeOpacity="0.4" />
            </Svg>
            <View style={styles.glowIconCenter}>
              <SyncfitMark width={48} height={48} />
            </View>
          </Animated.View>

          <Text style={styles.waitingTitle}>Waiting for them</Text>
          <Text style={styles.waitingSubtitle}>
            Once they accept your invite, you'll both{'\n'}be connected automatically.
          </Text>
          <Text style={styles.realtimeNote}>This page updates in real time — no need to refresh.</Text>

          {/* Countdown box */}
          <View style={styles.countdownBox}>
            <Text style={styles.countdownLabel}>LINK EXPIRES IN</Text>
            <Text style={styles.countdownTimer}>{formatTimer(countdown)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.resendButton}
          activeOpacity={0.8}
          onPress={() => router.replace('/(setup)/generate-invite' as any)}
        >
          <Text style={styles.resendButtonText}>Resend Link</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // — CONNECTED STATE — auto-navigate after 2.5s
  if (state === 'connected') {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => {
      const timer = setTimeout(() => {
        router.dismissAll();
        router.replace('/(app)/dashboard' as any);
      }, 2500);
      return () => clearTimeout(timer);
    }, []);

    return (
      <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <ScreenBackground variant="connected" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={styles.connectedEmoji}>🎉</Text>
          <Text style={styles.connectedTitle}>You're connected!</Text>
          <Text style={styles.connectedSubtitle}>
            Your partner accepted the invite.{'\n'}Time to start your streak.
          </Text>

          <View style={styles.connectedBanner}>
            <Text style={styles.connectedBannerText}>They're in! 🔥</Text>
            <Text style={styles.connectedBannerSub}>Taking you to dashboard…</Text>
          </View>
        </View>
      </View>
    );
  }

  // — EXPIRED STATE —
  return (
    <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground variant="expired" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={styles.expiredIconWrap}>
          <Text style={styles.expiredIcon}>🕐</Text>
        </View>
        <Text style={styles.expiredTitle}>Your invite expired</Text>
        <Text style={styles.expiredSubtitle}>
          They did not join in time. Generate a new{'\n'}link and try again.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        activeOpacity={0.85}
        onPress={() => router.replace('/(setup)/generate-invite' as any)}
      >
        <Text style={styles.primaryButtonText}>Generate New Link</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        activeOpacity={0.8}
        onPress={() => router.replace('/onboarding')}
      >
        <Text style={styles.secondaryButtonText}>I will do this later</Text>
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

  // Waiting
  glowWrap: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  glowIconCenter: {
    position: 'absolute',
  },
  waitingTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 10,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  waitingSubtitle: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
    fontFamily: Fonts.regular,
  },
  realtimeNote: {
    fontSize: 12,
    color: '#444',
    textAlign: 'center',
    marginBottom: 28,
    fontFamily: Fonts.regular,
  },
  countdownBox: {
    backgroundColor: '#111520',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e2535',
  },
  countdownLabel: {
    fontSize: 10,
    color: '#555',
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 6,
    fontFamily: Fonts.semiBold,
  },
  countdownTimer: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 2,
    fontFamily: Fonts.bold,
  },
  resendButton: {
    backgroundColor: '#1B212A',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#242A33',
    marginBottom: 16,
  },
  resendButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  // Connected
  connectedEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  connectedTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 10,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  connectedSubtitle: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    fontFamily: Fonts.regular,
  },
  connectedBanner: {
    backgroundColor: '#0f2318',
    borderWidth: 1,
    borderColor: '#1a4a2e',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  connectedBannerText: {
    color: '#4ade80',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    marginBottom: 4,
  },
  connectedBannerSub: {
    color: '#22863a',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },

  // Expired
  expiredIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  expiredIcon: {
    fontSize: 36,
  },
  expiredTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 10,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  expiredSubtitle: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    fontFamily: Fonts.regular,
  },

  // Shared buttons
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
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
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  relationshipRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 24,
  },
  relChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1B212A',
    borderWidth: 1,
    borderColor: '#242A33',
  },
  relChipActive: {
    backgroundColor: 'transparent',
    borderColor: '#F97316',
  },
  relChipError: {
    borderColor: '#ef4444',
  },
  relChipText: {
    color: '#8e8e93',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  relChipTextActive: {
    color: '#F97316',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 12,
    fontFamily: Fonts.regular,
  },
});
