import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="ceOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="cePurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.12} rx={width * 0.7} ry={height * 0.22} fill="url(#ceOrange)" />
      <Ellipse cx={width * 0.85} cy={height * 0.22} rx={width * 0.6} ry={height * 0.2} fill="url(#cePurple)" />
    </Svg>
  );
}

export default function ChangeEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [currentEmail, setCurrentEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setCurrentEmail(user.email);
    });
  }, []);

  const isValid = newEmail.includes('@') && newEmail.includes('.') && newEmail.trim() !== currentEmail.trim();

  const handleSend = async () => {
    if (!isValid || loading) return;
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setSent(true);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0a0a0f' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenBackground />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Email</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.subtitle}>We'll send a verification code to your new email.</Text>

        {sent ? (
          <View style={styles.sentBox}>
            <Text style={styles.sentTitle}>Verification sent ✓</Text>
            <Text style={styles.sentBody}>
              Check <Text style={{ color: '#fff' }}>{newEmail.trim()}</Text> and click the link to confirm your new email.
            </Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()} activeOpacity={0.85}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              {/* Current email */}
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>Current email</Text>
                <Text style={styles.currentEmailText}>{currentEmail || '—'}</Text>
              </View>

              <View style={styles.fieldDivider} />

              {/* New email */}
              <View style={styles.fieldBlock}>
                <Text style={styles.fieldLabel}>New email address</Text>
                <TextInput
                  style={styles.input}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  placeholder="new@example.com"
                  placeholderTextColor="#4a4d58"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  returnKeyType="done"
                  autoFocus
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, (!isValid || loading) && styles.primaryBtnDisabled]}
              activeOpacity={isValid ? 0.85 : 1}
              onPress={handleSend}
              disabled={!isValid || loading}
            >
              {loading ? <Spinner /> : <Text style={[styles.primaryBtnText, !isValid && styles.primaryBtnTextDisabled]}>Send Verification Code</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#F97316',
    fontSize: 22,
    fontFamily: Fonts.semiBold,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -0.3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  subtitle: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
    lineHeight: 20,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    overflow: 'hidden',
    marginBottom: 20,
  },
  fieldBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#1e2028',
    marginHorizontal: 16,
  },
  fieldLabel: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginBottom: 6,
  },
  currentEmailText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },
  input: {
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.regular,
    paddingVertical: 2,
  },
  primaryBtn: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    backgroundColor: '#2a1800',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  primaryBtnTextDisabled: {
    color: '#7a4010',
  },
  sentBox: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    padding: 24,
    gap: 8,
  },
  sentTitle: {
    color: '#22c55e',
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    marginBottom: 4,
  },
  sentBody: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
    lineHeight: 22,
    marginBottom: 16,
  },
  doneBtn: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
