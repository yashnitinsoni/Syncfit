import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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
        <RadialGradient id="fpOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="fpPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.35} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#fpOrange)" />
      <Ellipse cx={width * 0.65} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#fpPurple)" />
    </Svg>
  );
}

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  const canSubmit = isValidEmail(email);
  const emailError = emailTouched && email.trim() !== '' && !isValidEmail(email) ? 'Enter a valid email address' : '';

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenBackground />
      <View style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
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

        {/* Heading */}
        <Text style={styles.heading}>Forgot password?</Text>
        <Text style={styles.subheading}>Enter your email and we will send you a reset code.</Text>

        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, emailError ? styles.inputError : null]}
            placeholder="you@example.com"
            placeholderTextColor="#48484a"
            value={email}
            onChangeText={setEmail}
            onBlur={() => setEmailTouched(true)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoFocus
          />
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
        </View>

        {/* Success message */}
        {submitted && (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>
              If this email is registered, you'll receive a reset code shortly.
            </Text>
          </View>
        )}

        {/* Submit */}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryButton, (!canSubmit || loading) && styles.primaryButtonDisabled]}
          activeOpacity={canSubmit && !loading ? 0.85 : 1}
          disabled={!canSubmit || loading}
          onPress={async () => {
            if (!canSubmit || loading) return;
            setLoading(true);
            setError('');
            try {
              const { error: resetError } = await supabase.auth.resetPasswordForEmail(
                email.trim().toLowerCase(),
                { redirectTo: 'syncfit://reset-password' }
              );
              if (resetError) {
                setError(resetError.message);
                return;
              }
              setSubmitted(true);
              router.push({
                pathname: '/(auth)/check-email',
                params: { email: email.trim().toLowerCase(), mode: 'recovery' },
              });
            } catch {
              setError('Something went wrong. Please try again.');
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading
            ? <Spinner />
            : <Text style={[styles.primaryButtonText, !canSubmit && styles.primaryButtonTextDisabled]}>
                Send Reset Code
              </Text>
          }
        </TouchableOpacity>

        {/* Back to login */}
        <TouchableOpacity style={styles.backToLoginRow} onPress={() => router.push('/(auth)/log-in')} activeOpacity={0.75}>
          <Text style={styles.backToLoginText}>Back to log in</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  container: {
    flex: 1,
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
  brandWhite: {
    color: '#fff',
  },
  brandOrange: {
    color: '#F97316',
  },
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
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    color: '#8e8e93',
    marginBottom: 6,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  input: {
    backgroundColor: '#1B212A',
    borderWidth: 1,
    borderColor: '#242A33',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.regular,
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    marginTop: 4,
    fontFamily: Fonts.regular,
  },
  successBanner: {
    backgroundColor: '#0f2318',
    borderWidth: 1,
    borderColor: '#1a4a2e',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  successText: {
    color: '#4ade80',
    fontSize: 13,
    lineHeight: 20,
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
