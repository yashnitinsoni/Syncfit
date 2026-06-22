import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GoogleLogo from '../../assets/icons/google.svg';
import AppleLogo from '../../assets/icons/apple.svg';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="aiOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="aiPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.35} cy={height * 0.35} rx={width * 0.55} ry={height * 0.28} fill="url(#aiOrange)" />
      <Ellipse cx={width * 0.65} cy={height * 0.55} rx={width * 0.55} ry={height * 0.28} fill="url(#aiPurple)" />
    </Svg>
  );
}

const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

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

export default function AcceptInviteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // In production: read from deep link params
  // const { code, inviterName } = useLocalSearchParams<{ code?: string; inviterName?: string }>();
  const inviterName = 'Yash'; // mock
  const inviterInitial = inviterName.charAt(0).toUpperCase();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const errors = {
    name: submitted && name.trim() === '' ? 'Name is required' : '',
    email: submitted && email.trim() === '' ? 'Email is required'
      : (submitted || emailTouched) && email.trim() !== '' && !isValidEmail(email) ? 'Enter a valid email' : '',
    password: submitted && password === '' ? 'Password is required'
      : submitted && password.length < 8 ? 'Min 8 characters' : '',
    confirmPassword: submitted && confirmPassword === '' ? 'Please confirm your password'
      : (submitted || confirmTouched) && confirmPassword !== password ? 'Passwords do not match' : '',
  };

  const handleJoin = () => {
    setSubmitted(true);
    if (
      name.trim() &&
      isValidEmail(email) &&
      password.length >= 8 &&
      confirmPassword === password
    ) {
      router.replace('/(setup)/metric-selection' as any);
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo row */}
        <View style={styles.logoRow}>
          <SyncfitMark width={22} height={22} />
          <Text style={styles.brandTitle}>
            <Text style={styles.brandWhite}>SYNC</Text>
            <Text style={styles.brandOrange}>fit</Text>
          </Text>
        </View>

        {/* Inviter card */}
        <View style={styles.inviterCard}>
          <View style={styles.inviterAvatar}>
            <Text style={styles.inviterInitial}>{inviterInitial}</Text>
            <View style={styles.fireBadge}>
              <Text style={styles.fireEmoji}>🔥</Text>
            </View>
          </View>
          <View style={styles.inviterCardText}>
            <Text style={styles.inviterTitle}>{inviterName} invited you!</Text>
            <Text style={styles.inviterSubtitle}>
              You've been invited to build a streak together. Create your account to accept.
            </Text>
          </View>
        </View>

        <View style={styles.gap} />

        {/* Social buttons */}
        <TouchableOpacity style={styles.socialButton} activeOpacity={0.8}>
          <AppleLogo width={18} height={18} />
          <Text style={styles.socialButtonText}>Continue with Apple</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.socialButton, styles.socialButtonLast]} activeOpacity={0.8}>
          <GoogleLogo width={18} height={18} />
          <Text style={styles.socialButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={[styles.input, errors.name ? styles.inputError : null]}
            placeholder="Your name"
            placeholderTextColor="#48484a"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
        </View>

        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, (errors.email || emailExists) ? styles.inputError : null]}
            placeholder="you@example.com"
            placeholderTextColor="#48484a"
            value={email}
            onChangeText={(val) => { setEmail(val); setEmailExists(false); }}
            onBlur={() => setEmailTouched(true)}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {emailExists ? (
            <Text style={styles.errorText}>
              This email is already registered.{' '}
              <Text style={styles.errorLink} onPress={() => router.push('/(auth)/log-in')}>
                Log in →
              </Text>
            </Text>
          ) : errors.email ? (
            <Text style={styles.errorText}>{errors.email}</Text>
          ) : null}
        </View>

        {/* Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={[styles.input, errors.password ? styles.inputError : null]}
            placeholder="Min 8 characters"
            placeholderTextColor="#48484a"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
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
                      { backgroundColor: i <= strength.bars ? strength.color : '#242A33' },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.strengthLabel, { color: strength.color }]}>
                {strength.label}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Confirm password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Confirm password</Text>
          <TextInput
            style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
            placeholder="Confirm password"
            placeholderTextColor="#48484a"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            onBlur={() => setConfirmTouched(true)}
            secureTextEntry
          />
          {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
        </View>

        {/* Join button */}
        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.85}
          onPress={handleJoin}
        >
          <Text style={styles.primaryButtonText}>Join syncfit</Text>
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/log-in')}>
            <Text style={styles.loginLink}>Log in</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    flexGrow: 1,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  brandWhite: { color: '#fff' },
  brandOrange: { color: '#F97316' },
  inviterCard: {
    borderWidth: 1,
    borderColor: '#7a3a10',
    borderRadius: 16,
    backgroundColor: '#100800',
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    marginBottom: 4,
  },
  inviterAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  inviterInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
  },
  fireBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0a0a0f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fireEmoji: {
    fontSize: 14,
  },
  inviterCardText: {
    flex: 1,
  },
  inviterTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.3,
    marginBottom: 4,
    fontFamily: Fonts.bold,
  },
  inviterSubtitle: {
    fontSize: 12,
    color: '#8e8e93',
    lineHeight: 18,
    fontFamily: Fonts.regular,
  },
  gap: { height: 20 },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B212A',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#333A45',
    paddingVertical: 15,
    gap: 10,
    marginBottom: 10,
  },
  socialButtonLast: {
    marginBottom: 18,
  },
  socialButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#242A33',
  },
  dividerText: {
    color: '#48484a',
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  inputGroup: {
    marginBottom: 12,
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
  errorLink: {
    color: '#F97316',
    fontFamily: Fonts.semiBold,
    fontSize: 11,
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
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  loginLink: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
});
