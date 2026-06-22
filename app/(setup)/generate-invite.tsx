import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Share,
  Clipboard,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="giOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="giPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.35} cy={height * 0.4} rx={width * 0.55} ry={height * 0.30} fill="url(#giOrange)" />
      <Ellipse cx={width * 0.65} cy={height * 0.4} rx={width * 0.55} ry={height * 0.30} fill="url(#giPurple)" />
    </Svg>
  );
}

const formatCountdown = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return `${h}h ${m.toString().padStart(2, '0')}m`;
};

const generateCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

export default function GenerateInviteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { preloadedCode } = useLocalSearchParams<{ preloadedCode: string }>();
  const [countdown, setCountdown] = useState(0);
  const [code, setCode] = useState(preloadedCode || '');
  const [loadingCode, setLoadingCode] = useState(!preloadedCode);
  const [codeError, setCodeError] = useState('');
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const realtimeRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const inviteLink = `joinsyncfit.com/join?code=${code}`;
  const displayCode = code.length === 8 ? `${code.slice(0, 4)}–${code.slice(4)}` : '––––-––––';

  const startCountdown = (expiresAt: string) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    const updateCountdown = () => {
      const secsLeft = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setCountdown(secsLeft);
      if (secsLeft <= 0) clearInterval(countdownRef.current!);
    };
    updateCountdown();
    countdownRef.current = setInterval(updateCountdown, 1000);
  };

  useEffect(() => {
    const initCode = async () => {
      // If code was preloaded from metric-selection, just fetch its expiry
      if (preloadedCode) {
        try {
          const { data } = await supabase
            .from('invite_codes')
            .select('expires_at')
            .eq('code', preloadedCode)
            .maybeSingle();
          if (data) startCountdown(data.expires_at);
        } catch {}
        setLoadingCode(false);
        return;
      }

      setLoadingCode(true);
      setCodeError('');
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoadingCode(false); router.replace('/(auth)/log-in'); return; }

        // Check for existing unexpired code
        const { data: existing } = await supabase
          .from('invite_codes')
          .select('code, expires_at')
          .eq('created_by', user.id)
          .is('used_at', null)
          .eq('is_revoked', false)
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existing) {
          setCode(existing.code);
          startCountdown(existing.expires_at);
          setLoadingCode(false);
          return;
        }

        // Generate new code
        const newCode = generateCode();
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

        const { error } = await supabase.from('invite_codes').insert({
          code: newCode,
          created_by: user.id,
          expires_at: expiresAt,
        });

        if (error) {
          setCodeError('Failed to generate invite code. Please try again.');
          return;
        }

        setCode(newCode);
        startCountdown(expiresAt);
      } catch {
        setCodeError('Something went wrong. Please try again.');
      } finally {
        setLoadingCode(false);
      }
    };

    initCode();
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, []);

  // Watch for User 2 accepting — redirect to waiting-for-partner which handles
  // the relationship question + connected celebration automatically
  useEffect(() => {
    let cancelled = false;

    const startWatching = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      // Check immediately in case User 2 already joined
      const { data: existing } = await supabase
        .from('pairs')
        .select('id')
        .eq('user1_id', user.id)
        .eq('status', 'active')
        .maybeSingle();
      if (existing && !cancelled) {
        router.replace('/(setup)/waiting-for-partner' as any);
        return;
      }

      // Realtime subscription — unique name per mount to avoid duplicate channel error
      realtimeRef.current = supabase
        .channel(`gi-pairs-watch-${Date.now()}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'pairs',
          filter: `user1_id=eq.${user.id}`,
        }, () => {
          if (!cancelled) router.replace('/(setup)/waiting-for-partner' as any);
        })
        .subscribe();

      // Polling fallback every 5s
      pollRef.current = setInterval(async () => {
        const { data: poll } = await supabase
          .from('pairs')
          .select('id')
          .eq('user1_id', user.id)
          .eq('status', 'active')
          .maybeSingle();
        if (poll && !cancelled) {
          clearInterval(pollRef.current!);
          router.replace('/(setup)/waiting-for-partner' as any);
        }
      }, 5000);
    };

    startWatching();

    return () => {
      cancelled = true;
      clearInterval(pollRef.current!);
      if (realtimeRef.current) supabase.removeChannel(realtimeRef.current);
    };
  }, []);

  const handleShare = async () => {
    if (!code) return;
    try {
      await Share.share({
        message: `Join me on SYNCfit! Use my invite link: https://${inviteLink}`,
        url: `https://${inviteLink}`,
      });
    } catch (_) {}
  };

  const handleSentTheLink = () => {
    router.replace('/(setup)/waiting-for-partner' as any);
  };

  const handleLongPressCode = () => {
    if (!code) return;
    Clipboard.setString(code);
    Alert.alert('Copied!', 'Invite code copied to clipboard.');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      {/* Logo */}
      <View style={styles.logoRow}>
        <SyncfitMark width={22} height={22} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      {/* Heading */}
      <Text style={styles.heading}>Invite your person</Text>
      <Text style={styles.subheading}>
        Share this link with them. It expires in 48 hours and can only be used once.
      </Text>

      {/* Code card */}
      <TouchableOpacity
        style={styles.codeCard}
        activeOpacity={1}
        onLongPress={handleLongPressCode}
        delayLongPress={500}
        disabled={loadingCode || !code}
      >
        {loadingCode ? (
          <Spinner size={28} color="#F97316" />
        ) : codeError ? (
          <Text style={styles.codeErrorText}>{codeError}</Text>
        ) : (
          <>
            <Text style={styles.codeText}>{displayCode}</Text>
            <Text style={styles.codeLinkText}>{inviteLink}</Text>
            <Text style={styles.codeHint}>Hold to copy code</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={{ flex: 1 }} />

      {/* Have an invite code? */}
      <TouchableOpacity
        style={styles.inviteCodeRow}
        activeOpacity={0.75}
        onPress={() => router.push('/(auth)/enter-invite-code' as any)}
      >
        <Text style={styles.inviteCodeText}>Have an invite code?</Text>
      </TouchableOpacity>

      {/* Share button */}
      <TouchableOpacity
        style={[styles.primaryButton, (!code || loadingCode) && styles.primaryButtonDisabled]}
        activeOpacity={0.85}
        onPress={handleShare}
        disabled={!code || loadingCode}
      >
        <Text style={styles.primaryButtonText}>Share Invite Link</Text>
      </TouchableOpacity>

      {/* I've sent the link */}
      <TouchableOpacity
        style={[styles.secondaryButton, (!code || loadingCode) && styles.secondaryButtonDisabled]}
        activeOpacity={0.8}
        onPress={handleSentTheLink}
        disabled={!code || loadingCode}
      >
        <Text style={styles.secondaryButtonText}>I've sent the link</Text>
      </TouchableOpacity>

      {/* Expiry note */}
      <Text style={styles.expiryNote}>
        One active invite at a time · expires in {formatCountdown(countdown)}
      </Text>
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
    marginBottom: 28,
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
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 8,
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    lineHeight: 22,
    marginBottom: 24,
    fontFamily: Fonts.regular,
  },
  codeCard: {
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 24,
  },
  codeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#F97316',
    letterSpacing: 3,
    fontFamily: Fonts.bold,
    marginBottom: 8,
  },
  codeLinkText: {
    fontSize: 12,
    color: '#7a4010',
    fontFamily: Fonts.regular,
    marginBottom: 6,
  },
  codeHint: {
    fontSize: 10,
    color: '#F97316',
    fontFamily: Fonts.regular,
    letterSpacing: 0.3,
    opacity: 0.45,
  },
  codeErrorText: {
    fontSize: 13,
    color: '#ef4444',
    fontFamily: Fonts.regular,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryButtonDisabled: {
    backgroundColor: '#7a3a10',
    opacity: 0.5,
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
    marginBottom: 10,
  },
  secondaryButtonDisabled: {
    opacity: 0.35,
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  expiryNote: {
    textAlign: 'center',
    fontSize: 12,
    color: '#555',
    marginBottom: 16,
    fontFamily: Fonts.regular,
  },
  inviteCodeRow: {
    alignItems: 'center',
    paddingVertical: 4,
    marginBottom: 16,
  },
  inviteCodeText: {
    color: '#F97316',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
});
