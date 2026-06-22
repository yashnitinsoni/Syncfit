import {
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  useWindowDimensions,
  TextInput,
  Animated,
  Keyboard,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useRef, useEffect } from 'react';
import { Spinner } from '../../components/Spinner';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="ceOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="cePurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.35} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#ceOrange)" />
      <Ellipse cx={width * 0.65} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#cePurple)" />
    </Svg>
  );
}

const OTP_LENGTH = 6;

export default function CheckEmailScreen() {
  const router = useRouter();
  const { mode, email: emailParam } = useLocalSearchParams<{ mode?: string; email?: string }>();
  const email = emailParam ?? '';
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const cursorAnim = useRef(new Animated.Value(1)).current;
  const [resendCooldown, setResendCooldown] = useState(30);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    cooldownRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => {
      clearInterval(cooldownRef.current!);
    };
  }, []);

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setResendCooldown(30);
    cooldownRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
    // Call Supabase resend
    const type = mode === 'recovery' ? 'recovery' : 'signup';
    await supabase.auth.resend({ type, email });
  };

  const handleVerify = async () => {
    if (!canVerify || loading) return;
    setLoading(true);
    setOtpError('');
    try {
      const type = mode === 'recovery' ? 'recovery' : 'signup';
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type,
      });
      if (error) {
        setOtpError(error.message.includes('expired')
          ? 'Code expired. Please resend.'
          : 'Invalid code. Please try again.');
        setOtp('');
        setTimeout(() => inputRef.current?.focus(), 100);
        return;
      }
      // Success
      if (mode === 'recovery') {
        router.replace('/(auth)/reset-password');
      } else {
        router.replace('/(setup)/metric-selection');
      }
    } catch {
      setOtpError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cursorAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(cursorAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
    setOtp(cleaned);
    if (otpError) setOtpError('');
  };

  const canVerify = otp.length === OTP_LENGTH;
  const chars = otp.split('');
  const cursorIndex = chars.length;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
    <View style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      {/* Back */}
      <TouchableOpacity style={styles.backRow} onPress={() => router.back()} activeOpacity={0.7}>
        <Text style={styles.backArrow}>←</Text>
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      {/* Logo */}
      <View style={styles.logoRow}>
        <SyncfitMark width={26} height={26} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      {/* Email icon */}
      <View style={styles.iconWrap}>
        <View style={styles.iconBox}>
          <Text style={styles.iconEmoji}>✉️</Text>
        </View>
      </View>

      {/* Heading */}
      <Text style={styles.heading}>Check your email</Text>
      <Text style={styles.subheading}>
        We sent a 6-digit code to{' '}
        <Text style={styles.emailBold}>{email || 'your email'}</Text>
      </Text>
      <Text style={styles.spamNote}>If you do not see it check your spam folder.</Text>

      {/* OTP boxes */}
      <TouchableOpacity
        style={styles.otpRow}
        activeOpacity={1}
        onPress={() => inputRef.current?.focus()}
      >
        {Array.from({ length: OTP_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.otpBox,
              i === cursorIndex && styles.otpBoxActive,
              chars[i] ? styles.otpBoxFilled : null,
            ]}
          >
            {chars[i] ? (
              <Text style={styles.otpChar}>{chars[i]}</Text>
            ) : i === cursorIndex ? (
              <Animated.View style={[styles.cursor, { opacity: cursorAnim }]} />
            ) : null}
          </View>
        ))}

        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={handleChange}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          style={styles.hiddenInput}
          caretHidden
          autoFocus
        />
      </TouchableOpacity>

      {/* OTP error */}
      {otpError ? <Text style={styles.otpError}>{otpError}</Text> : null}

      {/* Verify */}
      <TouchableOpacity
        style={[styles.primaryButton, (!canVerify || loading) && styles.primaryButtonDisabled]}
        activeOpacity={canVerify ? 0.85 : 1}
        onPress={handleVerify}
        disabled={!canVerify || loading}
      >
        {loading
          ? <Spinner />
          : <Text style={[styles.primaryButtonText, !canVerify && styles.primaryButtonTextDisabled]}>
              Verify Code
            </Text>
        }
      </TouchableOpacity>

      {/* Resend */}
      <View style={styles.resendRow}>
        <Text style={styles.resendText}>Didn't get it? </Text>
        <TouchableOpacity activeOpacity={resendCooldown > 0 ? 1 : 0.75} onPress={handleResend}>
          <Text style={[
            styles.resendLink,
            resendCooldown > 0 && styles.resendLinkDisabled,
          ]}>
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Back to login */}
      <TouchableOpacity style={styles.backToLoginRow} onPress={() => router.push('/(auth)/log-in')} activeOpacity={0.75}>
        <Text style={styles.backToLoginText}>Back to log in</Text>
      </TouchableOpacity>
    </View>
    </TouchableWithoutFeedback>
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
    marginBottom: 32,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  brandWhite: {
    color: '#fff',
  },
  brandOrange: {
    color: '#F97316',
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#2a1a0e',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3d2510',
  },
  iconEmoji: {
    fontSize: 32,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 4,
    fontFamily: Fonts.regular,
  },
  emailBold: {
    color: '#fff',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  spamNote: {
    fontSize: 12,
    color: '#555',
    textAlign: 'center',
    marginBottom: 28,
    fontFamily: Fonts.regular,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 24,
  },
  otpBox: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: '#1B212A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#242A33',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxActive: {
    borderColor: '#F97316',
  },
  otpBoxFilled: {
    borderColor: '#F97316',
  },
  otpChar: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F97316',
    fontFamily: Fonts.bold,
  },
  cursor: {
    width: 2,
    height: 24,
    backgroundColor: '#F97316',
    borderRadius: 1,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  otpError: {
    color: '#ef4444',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
    fontFamily: Fonts.regular,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonDisabled: {
    backgroundColor: '#1B212A',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  primaryButtonTextDisabled: {
    color: '#555',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  resendText: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  resendLink: {
    color: '#F97316',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  resendLinkDisabled: {
    color: '#555',
  },
  backToLoginRow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  backToLoginText: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
});
