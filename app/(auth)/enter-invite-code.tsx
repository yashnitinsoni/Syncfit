import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  TextInput,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useRef, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PENDING_INVITE_KEY } from '../../lib/consumePendingInvite';
import { isOnline, NO_INTERNET_MSG } from '../../lib/network';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="eiOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.18" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.08" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse
        cx={width * 0.5}
        cy={height * 0.42}
        rx={width * 0.65}
        ry={height * 0.22}
        fill="url(#eiOrange)"
      />
    </Svg>
  );
}

const CODE_LENGTH = 8;

export default function EnterInviteCodeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const [codeError, setCodeError] = useState('');
  const [loading, setLoading] = useState(false);
  const cursorAnim = useRef(new Animated.Value(1)).current;

  const canContinue = code.length === CODE_LENGTH;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(cursorAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleChange = (text: string) => {
    const cleaned = text.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, CODE_LENGTH);
    setCode(cleaned);
    if (codeError) setCodeError('');
  };

  const handleContinue = async () => {
    if (!canContinue || loading) return;
    if (!await isOnline()) { setCodeError(NO_INTERNET_MSG); return; }
    setLoading(true);
    setCodeError('');
    try {
      const { data: invite, error: lookupError } = await supabase
        .from('invite_codes')
        .select('id, created_by, relationship_type, expires_at, used_at, is_revoked')
        .eq('code', code.toUpperCase())
        .maybeSingle();

      if (lookupError) { setCodeError('Could not verify code. Check your connection and try again.'); return; }
      if (!invite) { setCodeError('Invalid invite code. Please check and try again.'); return; }
      if (invite.used_at) { setCodeError('This code has already been used.'); return; }
      if (invite.is_revoked) { setCodeError('This invite code has been revoked.'); return; }
      if (new Date(invite.expires_at) < new Date()) { setCodeError('This invite code has expired.'); return; }

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        await AsyncStorage.setItem(PENDING_INVITE_KEY, code.toUpperCase());
        router.replace('/(auth)/log-in' as any);
        return;
      }

      if (invite.created_by === user.id) { setCodeError("You can't use your own invite code."); return; }

      const { data: existingPair } = await supabase
        .from('pairs')
        .select('id')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .maybeSingle();

      if (existingPair) { setCodeError("You're already paired with someone."); return; }

      const { error: pairError } = await supabase.from('pairs').insert({
        user1_id: invite.created_by,
        user2_id: user.id,
        relationship_type: invite.relationship_type,
        status: 'active',
      });

      if (pairError) { setCodeError(`Failed to join: ${pairError.message}`); return; }

      await supabase.from('invite_codes').update({
        used_at: new Date().toISOString(),
        used_by: user.id,
      }).eq('id', invite.id);

      const { data: goals } = await supabase
        .from('user_goals')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (goals) {
        router.replace('/(setup)/connected' as any);
      } else {
        router.replace('/(setup)/metric-selection' as any);
      }
    } catch {
      setCodeError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      <TouchableOpacity style={styles.backRow} onPress={() => router.back()} activeOpacity={0.7}>
        <Text style={styles.backArrow}>←</Text>
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <View style={styles.logoRow}>
        <SyncfitMark width={26} height={26} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      <Text style={styles.heading}>Enter invite code</Text>
      <Text style={styles.subheading}>Paste the code your person sent you.</Text>

      {/* Code card — same style as generate-invite */}
      <TouchableOpacity
        style={styles.codeCard}
        activeOpacity={1}
        onPress={() => inputRef.current?.focus()}
      >
        <View style={styles.codeRow}>
          {/* Left 4 */}
          {Array.from({ length: 4 }).map((_, i) => {
            const isActive = i === code.length && code.length < CODE_LENGTH;
            return (
              <View key={`l${i}`} style={styles.codeSlot}>
                {isActive && (
                  <Animated.View style={[styles.cursor, { opacity: cursorAnim }]} />
                )}
                <Text style={[styles.codeText, !code[i] && { opacity: 0.3 }]}>
                  {code[i] ?? '–'}
                </Text>
              </View>
            );
          })}
          <Text style={styles.codeSeparator}> – </Text>
          {/* Right 4 */}
          {Array.from({ length: 4 }).map((_, i) => {
            const globalIdx = i + 4;
            const isActive = globalIdx === code.length && code.length < CODE_LENGTH;
            return (
              <View key={`r${i}`} style={styles.codeSlot}>
                {isActive && (
                  <Animated.View style={[styles.cursor, { opacity: cursorAnim }]} />
                )}
                <Text style={[styles.codeText, !code[globalIdx] && { opacity: 0.3 }]}>
                  {code[globalIdx] ?? '–'}
                </Text>
              </View>
            );
          })}
        </View>

        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={CODE_LENGTH}
          style={styles.hiddenInput}
          caretHidden
          autoFocus
        />
      </TouchableOpacity>

      <Text style={styles.hint}>Codes expire after 48 hours and can only be used once.</Text>
      {codeError ? <Text style={styles.errorText}>{codeError}</Text> : null}

      <TouchableOpacity
        style={[styles.primaryButton, (!canContinue || loading) && styles.primaryButtonDisabled]}
        activeOpacity={canContinue ? 0.85 : 1}
        onPress={handleContinue}
        disabled={!canContinue || loading}
      >
        {loading
          ? <Spinner />
          : <Text style={[styles.primaryButtonText, !canContinue && styles.primaryButtonTextDisabled]}>
              Continue
            </Text>
        }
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
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 14,
  },
  backArrow: {
    color: '#F97316',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  backText: {
    color: '#F97316',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 28,
  },
  brandTitle: {
    fontSize: 20,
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
    marginBottom: 28,
    fontFamily: Fonts.regular,
  },
  // Card: transparent bg, same border as generate-invite
  codeCard: {
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 12,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cursor: {
    position: 'absolute',
    width: 2,
    height: 30,
    backgroundColor: '#F97316',
    borderRadius: 1,
    bottom: 2,
  },
  codeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#F97316',
    letterSpacing: 3,
    fontFamily: Fonts.bold,
  },
  codeSeparator: {
    fontSize: 32,
    fontWeight: '700',
    color: '#F97316',
    opacity: 1,
    letterSpacing: 0,
    fontFamily: Fonts.bold,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  hint: {
    fontSize: 12,
    color: '#8e8e93',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Fonts.regular,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: Fonts.regular,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryButtonDisabled: {
    backgroundColor: '#2a1800',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  primaryButtonTextDisabled: {
    color: '#7a4010',
  },
});
