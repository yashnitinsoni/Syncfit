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
import { useState, useEffect, useRef } from 'react';
import type { TextInput as TextInputType } from 'react-native';
import { consumePendingInvite } from '../../lib/consumePendingInvite';
import { isOnline, NO_INTERNET_MSG } from '../../lib/network';
import { routeAfterAuth } from '../../lib/routeAfterAuth';
import { Keyboard } from 'react-native';
import { Spinner } from '../../components/Spinner';
import GoogleLogo from '../../assets/icons/google.svg';
import AppleLogo from '../../assets/icons/apple.svg';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="suOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="suPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.4" stopColor="#6366F1" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#6366F1" stopOpacity="0.015" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse
        cx={width * 0.35}
        cy={height * 0.5}
        rx={width * 0.55}
        ry={height * 0.30}
        fill="url(#suOrange)"
      />
      <Ellipse
        cx={width * 0.65}
        cy={height * 0.5}
        rx={width * 0.55}
        ry={height * 0.30}
        fill="url(#suPurple)"
      />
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

export default function SignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInputType>(null);
  const passwordRef = useRef<TextInputType>(null);
  const confirmPasswordRef = useRef<TextInputType>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const checkEmailExists = async (val: string) => {
    if (!isValidEmail(val)) return;
    setCheckingEmail(true);
    try {
      const { data, error } = await supabase.rpc('check_email_exists', { p_email: val.trim().toLowerCase() });
      if (!error && data === true) setEmailExists(true);
    } catch {
      // ignore — don't block UX on network error
    } finally {
      setCheckingEmail(false);
    }
  };

  const errors = {
    name: submitted && name.trim() === '' ? 'Name is required' : '',
    email: submitted && email.trim() === '' ? 'Email is required'
      : (submitted || emailTouched) && email.trim() !== '' && !isValidEmail(email) ? 'Enter a valid email' : '',
    password: submitted && password === '' ? 'Password is required'
      : submitted && password.length < 8 ? 'Min 8 characters' : '',
    confirmPassword: submitted && confirmPassword === '' ? 'Please confirm your password'
      : (submitted || confirmTouched) && confirmPassword !== password ? 'Passwords do not match' : '',
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    setAuthError('');

    if (
      !name.trim() ||
      !isValidEmail(email) ||
      password.length < 8 ||
      confirmPassword !== password
    ) return;

    if (!await isOnline()) { setAuthError(NO_INTERNET_MSG); return; }
    setLoading(true);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            name: name.trim(),
            timezone,
            auth_provider: 'email',
          },
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes('already registered') ||
            error.message.toLowerCase().includes('already exists') ||
            error.message.toLowerCase().includes('user already')) {
          setEmailExists(true);
        } else {
          setAuthError(error.message);
        }
        return;
      }

      // Success — consume any pending invite, then navigate
      setAccountCreated(true);
      const { data: { user: newUser } } = await supabase.auth.getUser();
      let expiredInvite = false;
      if (newUser) {
        const inviteResult = await consumePendingInvite(newUser.id);
        if (inviteResult === 'expired') expiredInvite = true;
      }
      setTimeout(() => {
        router.replace(expiredInvite
          ? '/(setup)/metric-selection?inviteExpired=1' as any
          : '/(setup)/metric-selection' as any
        );
      }, 1500);
    } catch (e) {
      setAuthError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (googleLoading) return;
    if (!await isOnline()) { setAuthError(NO_INTERNET_MSG); return; }
    setGoogleLoading(true);
    setAuthError('');
    try {
      const redirectTo = makeRedirectUri({ scheme: 'syncfit', path: 'auth/callback' });
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) {
        setAuthError('Google sign in failed. Please try again.');
        return;
      }
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        // Supabase may return tokens as query params (?access_token=) or hash fragment (#access_token=)
        const params = url.searchParams.get('access_token')
          ? url.searchParams
          : new URLSearchParams(url.hash.replace('#', ''));
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        if (accessToken && refreshToken) {
          await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        }
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await consumePendingInvite(user.id);
        await routeAfterAuth(user.id, router);
      }
    } catch {
      setAuthError('Something went wrong. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Auth header */}
        <View style={styles.authHeader}>
          <View style={styles.authLogo}>
            <SyncfitMark width={26} height={26} />
            <Text style={styles.brandTitle}>
              <Text style={styles.brandWhite}>SYNC</Text>
              <Text style={styles.brandOrange}>fit</Text>
            </Text>
          </View>
          <Text style={styles.heading}>Create account</Text>
          <Text style={styles.subheading}>Start your fitness journey together.</Text>
        </View>

        {/* Auth body */}
        <View style={styles.authBody}>
          <TouchableOpacity style={styles.socialButton} activeOpacity={0.8}>
            <AppleLogo width={18} height={18} />
            <Text style={styles.socialButtonText}>Continue with Apple</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.socialButton, styles.socialButtonLast, googleLoading && { opacity: 0.6 }]}
            activeOpacity={0.8}
            onPress={handleGoogleSignUp}
            disabled={googleLoading}
          >
            {googleLoading
              ? <Spinner size={20} />
              : <>
                  <GoogleLogo width={18} height={18} />
                  <Text style={styles.socialButtonText}>Continue with Google</Text>
                </>
            }
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              style={[styles.input, errors.name ? styles.inputError : null]}
              placeholder="Your name"
              placeholderTextColor="#48484a"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              blurOnSubmit={false}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              ref={emailRef}
              style={[styles.input, (errors.email || emailExists) ? styles.inputError : null]}
              placeholder="you@example.com"
              placeholderTextColor="#48484a"
              value={email}
              onChangeText={(val) => { setEmail(val); setEmailExists(false); }}
              onBlur={() => { setEmailTouched(true); checkEmailExists(email); }}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              blurOnSubmit={false}
            />
            {emailExists ? (
              <Text style={styles.errorText}>
                Account exists.{' '}
                <Text style={styles.errorLink} onPress={() => router.push('/(auth)/log-in')}>
                  Log in →
                </Text>
              </Text>
            ) : errors.email ? (
              <Text style={styles.errorText}>{errors.email}</Text>
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              ref={passwordRef}
              style={[styles.input, errors.password ? styles.inputError : null]}
              placeholder="Min 8 characters"
              placeholderTextColor="#48484a"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
              blurOnSubmit={false}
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

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm password</Text>
            <TextInput
              ref={confirmPasswordRef}
              style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
              placeholder="Confirm password"
              placeholderTextColor="#48484a"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              onBlur={() => setConfirmTouched(true)}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />
            {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
          </View>

          {accountCreated && (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>🎉 Account created! Welcome to SYNCfit</Text>
            </View>
          )}

          {authError ? (
            <Text style={styles.authErrorText}>{authError}</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryButton, (loading || accountCreated) && styles.primaryButtonDisabled]}
            activeOpacity={0.85}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading
              ? <Spinner />
              : <Text style={styles.primaryButtonText}>Create Account</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.inviteCodeRow} activeOpacity={0.75} onPress={() => router.push('/(auth)/enter-invite-code')}>
            <Text style={styles.inviteCodeText}>Have an invite code?</Text>
          </TouchableOpacity>

          <View style={styles.authFooter}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/log-in')}>
              <Text style={styles.footerLink}>Log in</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    backgroundColor: 'transparent',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 0,
  },
  spacer: {
    flex: 1,
    minHeight: 0,
  },
  authHeader: {
    paddingHorizontal: 24,
    paddingBottom: 4,
  },
  authLogo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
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
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 5,
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    lineHeight: 22,
    fontFamily: Fonts.regular,
  },
  authBody: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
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
  checkingText: {
    color: '#8e8e93',
    fontSize: 11,
    marginTop: 4,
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
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  authErrorText: {
    color: '#ef4444',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
    fontFamily: Fonts.regular,
  },
  successBanner: {
    backgroundColor: '#0f2318',
    borderWidth: 1,
    borderColor: '#1a4a2e',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  successBannerText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: Fonts.medium,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  inviteCodeRow: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  inviteCodeText: {
    color: '#F97316',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  footerWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  authFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 8,
  },
  footerText: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  footerLink: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
});
