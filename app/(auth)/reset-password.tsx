import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';

const getPasswordStrength = (val: string): { label: string; color: string; bars: number } => {
  if (val.length === 0) return { label: '', color: '', bars: 0 };
  if (val.length < 8) return { label: 'Too short', color: '#ef4444', bars: 1 };
  const hasUpper = /[A-Z]/.test(val);
  const hasNumber = /[0-9]/.test(val);
  const hasSpecial = /[^A-Za-z0-9]/.test(val);
  const score = [hasUpper, hasNumber, hasSpecial].filter(Boolean).length;
  if (score <= 1) return { label: 'Weak', color: '#f97316', bars: 2 };
  if (score === 2) return { label: 'Medium', color: '#eab308', bars: 3 };
  return { label: 'Strong', color: '#22c55e', bars: 4 };
};
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import { Fonts } from '../../constants/fonts';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="rpOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="rpPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.35} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#rpOrange)" />
      <Ellipse cx={width * 0.65} cy={height * 0.5} rx={width * 0.55} ry={height * 0.30} fill="url(#rpPurple)" />
    </Svg>
  );
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [success, setSuccess] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  // Check that we actually have a recovery session (set by verifyOtp in check-email)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      // After verifyOtp with type 'recovery', Supabase sets the session
      setHasRecoverySession(!!data.session);
    });
  }, []);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => router.replace('/(auth)/log-in'), 2000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const errors = {
    password: submitted && password === '' ? 'Password is required'
      : submitted && password.length < 8 ? 'Min 8 characters' : '',
    confirmPassword: submitted && confirmPassword === '' ? 'Please confirm your password'
      : (submitted || confirmTouched) && confirmPassword !== password ? 'Passwords do not match' : '',
  };

  const canSubmit = password.length >= 8 && confirmPassword === password;

  const handleSubmit = async () => {
    setSubmitted(true);
    setAuthError('');
    if (!canSubmit) return;

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setSuccess(true);
      // Sign out after password update so user logs in fresh
      await supabase.auth.signOut();
    } catch {
      setAuthError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={styles.heading}>Set new password</Text>
        <Text style={styles.subheading}>Choose a strong password you'll remember.</Text>

        {/* Success banner — only show when recovery session is active */}
        {hasRecoverySession && (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>✓  Code verified, set your new password</Text>
          </View>
        )}

        {/* New password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>New password</Text>
          <TextInput
            style={[styles.input, errors.password ? styles.inputError : null]}
            placeholder="Min 8 characters"
            placeholderTextColor="#48484a"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoFocus
          />
          {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : password.length > 0 ? (
              <View style={styles.strengthRow}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3, 4].map(i => (
                    <View
                      key={i}
                      style={[
                        styles.strengthBar,
                        { backgroundColor: i <= getPasswordStrength(password).bars ? getPasswordStrength(password).color : '#242A33' },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[styles.strengthLabel, { color: getPasswordStrength(password).color }]}>
                  {getPasswordStrength(password).label}
                </Text>
              </View>
            ) : null}
        </View>

        {/* Confirm password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Confirm password</Text>
          <TextInput
            style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
            placeholder="Repeat password"
            placeholderTextColor="#48484a"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            onBlur={() => setConfirmTouched(true)}
            secureTextEntry
          />
          {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
        </View>

        {/* Auth error */}
        {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

        {/* Success toast */}
        {success && (
          <View style={styles.successToast}>
            <Text style={styles.successToastText}>🎉  Password updated! Redirecting to log in</Text>
          </View>
        )}

        {/* Submit */}
        <TouchableOpacity
          style={[styles.primaryButton, (!canSubmit || loading) && styles.primaryButtonDisabled]}
          activeOpacity={canSubmit && !loading ? 0.85 : 1}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <Spinner />
            : <Text style={[styles.primaryButtonText, !canSubmit && styles.primaryButtonTextDisabled]}>
                Update Password
              </Text>
          }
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
    marginBottom: 20,
    fontFamily: Fonts.regular,
  },
  successBanner: {
    backgroundColor: '#0f2318',
    borderWidth: 1,
    borderColor: '#1a4a2e',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  successText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  inputGroup: {
    marginBottom: 14,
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
  successToast: {
    backgroundColor: '#0f2318',
    borderWidth: 1,
    borderColor: '#1a4a2e',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  successToastText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: Fonts.medium,
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Fonts.regular,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 4,
    flex: 1,
  },
  strengthBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '600',
    width: 48,
    textAlign: 'right',
    fontFamily: Fonts.semiBold,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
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
