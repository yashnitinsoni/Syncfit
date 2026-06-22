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
import { Keyboard } from 'react-native';
import { Spinner } from '../../components/Spinner';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GoogleLogo from '../../assets/icons/google.svg';
import AppleLogo from '../../assets/icons/apple.svg';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { isOnline, NO_INTERNET_MSG } from '../../lib/network';
import { routeAfterAuth } from '../../lib/routeAfterAuth';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="liOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.4" stopColor="#F97316" stopOpacity="0.06" />
          <Stop offset="0.7" stopColor="#F97316" stopOpacity="0.02" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="liPurple" cx="50%" cy="50%" r="50%">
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
        fill="url(#liOrange)"
      />
      <Ellipse
        cx={width * 0.65}
        cy={height * 0.5}
        rx={width * 0.55}
        ry={height * 0.30}
        fill="url(#liPurple)"
      />
    </Svg>
  );
}

export default function LogInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputType>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [accountNotFound, setAccountNotFound] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [inviteExpired, setInviteExpired] = useState(false);

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const errors = {
    email: submitted && email.trim() === '' ? 'Email is required'
      : (submitted || emailTouched) && email.trim() !== '' && !isValidEmail(email) ? 'Enter a valid email' : '',
    password: submitted && password === '' ? 'Password is required' : '',
  };

  const checkAccountExists = async (val: string) => {
    if (!isValidEmail(val)) return;
    setCheckingEmail(true);
    try {
      const { data, error } = await supabase.rpc('check_email_exists', { p_email: val.trim().toLowerCase() });
      if (!error && data === false) setAccountNotFound(true);
    } catch {
      // ignore
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleLogin = async () => {
    setSubmitted(true);
    setAuthError('');

    if (!isValidEmail(email) || !password) return;
    if (!await isOnline()) { setAuthError(NO_INTERNET_MSG); return; }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('invalid') || msg.includes('credentials') || msg.includes('wrong')) {
          setAuthError('Incorrect password.');
        } else {
          setAuthError(error.message);
        }
        return;
      }

      const userId = data.user?.id;
      if (!userId) { setAuthError('Something went wrong. Please try again.'); return; }

      // Consume pending invite if any
      const inviteResult = await consumePendingInvite(userId);
      if (inviteResult === 'expired') { setInviteExpired(true); }

      await routeAfterAuth(userId, router);
    } catch {
      setAuthError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (googleLoading) return;
    if (!await isOnline()) { setAuthError(NO_INTERNET_MSG); return; }
    setGoogleLoading(true);
    setAuthError('');
    try {
      const redirectTo = makeRedirectUri({ scheme: 'syncfit', path: 'auth/callback' });
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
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
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand */}
        <View style={styles.authLogo}>
          <SyncfitMark width={26} height={26} />
          <Text style={styles.brandTitle}>
            <Text style={styles.brandWhite}>SYNC</Text>
            <Text style={styles.brandOrange}>fit</Text>
          </Text>
        </View>

        <Text style={styles.heading}>Welcome back</Text>
        <Text style={styles.subheading}>Log in to keep your streak alive.</Text>

        {/* Social buttons */}
        <TouchableOpacity style={styles.socialButton} activeOpacity={0.8}>
          <AppleLogo width={18} height={18} />
          <Text style={styles.socialButtonText}>Continue with Apple</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.socialButton, styles.socialButtonLast, googleLoading && { opacity: 0.6 }]}
          activeOpacity={0.8}
          onPress={handleGoogleLogin}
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

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Expired invite banner */}
        {inviteExpired && (
          <View style={styles.expiredBanner}>
            <Text style={styles.expiredBannerText}>
              ⏱ Invite link expired. Ask your partner to send a new one.
            </Text>
          </View>
        )}

        {/* Form fields */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, errors.email ? styles.inputError : null]}
            placeholder="you@example.com"
            placeholderTextColor="#48484a"
            value={email}
            onChangeText={(val) => { setEmail(val); setAuthError(''); setAccountNotFound(false); }}
            onBlur={() => { setEmailTouched(true); checkAccountExists(email); }}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            blurOnSubmit={false}
          />
          {accountNotFound ? (
            <Text style={styles.errorText}>
              No account found.{' '}
              <Text style={styles.errorLink} onPress={() => router.push('/(auth)/sign-up')}>Sign up →</Text>
            </Text>
          ) : errors.email ? (
            <Text style={styles.errorText}>{errors.email}</Text>
          ) : null}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            ref={passwordRef}
            style={[styles.input, (errors.password || (authError && authError !== '__no_account__')) ? styles.inputError : null]}
            placeholder="Your password"
            placeholderTextColor="#48484a"
            value={password}
            onChangeText={(val) => { setPassword(val); setAuthError(''); }}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />
          {authError && authError !== '__no_account__' ? (
            <Text style={styles.errorText}>{authError}</Text>
          ) : errors.password ? (
            <Text style={styles.errorText}>{errors.password}</Text>
          ) : null}
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
          activeOpacity={0.85}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading
            ? <Spinner />
            : <Text style={styles.primaryButtonText}>Log In</Text>
          }
        </TouchableOpacity>

        {/* Forgot password */}
        <TouchableOpacity style={styles.forgotRow} activeOpacity={0.75} onPress={() => router.push('/(auth)/forgot-password')}>
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>

        <View style={styles.separatorLine} />

        {/* Invite code */}
        <TouchableOpacity style={styles.inviteCodeRow} activeOpacity={0.75} onPress={() => router.push('/(auth)/enter-invite-code')}>
          <Text style={styles.inviteCodeText}>Have an invite code?</Text>
        </TouchableOpacity>

        {/* Sign up inline */}
        <View style={styles.signupRow}>
          <Text style={styles.signupText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/sign-up')}>
            <Text style={styles.signupLink}>Sign up</Text>
          </TouchableOpacity>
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
  container: {
    padding: 24,
    paddingBottom: 0,
    flexGrow: 1,
  },
  spacer: {
    flex: 1,
    minHeight: 0,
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
    fontSize: 30,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    marginBottom: 28,
    lineHeight: 22,
    fontFamily: Fonts.regular,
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
  expiredBanner: {
    backgroundColor: '#1a0d00',
    borderWidth: 1,
    borderColor: '#7a3a10',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  expiredBannerText: {
    color: '#F97316',
    fontSize: 13,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    marginTop: 4,
    fontFamily: Fonts.regular,
  },
  errorLink: {
    color: '#F97316',
    fontSize: 11,
    fontFamily: Fonts.semiBold,
  },
  checkingText: {
    color: '#8e8e93',
    fontSize: 11,
    marginTop: 4,
    fontFamily: Fonts.regular,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  forgotRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
  },
  separatorLine: {
    height: 1,
    backgroundColor: '#242A33',
  },
  forgotText: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  inviteCodeRow: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 4,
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
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 120,
    paddingBottom: 48,
  },
  signupText: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  signupLink: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
});
