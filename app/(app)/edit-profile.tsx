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
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { cache } from '../../lib/cache';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="epOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="epPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.12} rx={width * 0.7} ry={height * 0.22} fill="url(#epOrange)" />
      <Ellipse cx={width * 0.85} cy={height * 0.22} rx={width * 0.6} ry={height * 0.2} fill="url(#epPurple)" />
    </Svg>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#F97316', '#6366F1', '#ec4899', '#14b8a6', '#f59e0b', '#8b5cf6', '#ef4444', '#22c55e'];

function getAvatarColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [userId, setUserId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      setEmail(user.email || '');

      // Show cached name instantly
      const cached = cache.get<{ name: string }>(`profile:${user.id}`);
      if (cached) setName(cached.name);

      const { data: me } = await supabase
        .from('users')
        .select('name')
        .eq('id', user.id)
        .maybeSingle();
      if (me) {
        setName(me.name || '');
        cache.set(`profile:${user.id}`, { name: me.name || '' });
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!userId || loading) return;
    const trimmed = name.trim();
    if (!trimmed) { Alert.alert('Name required', 'Please enter your name.'); return; }

    setLoading(true);
    const { error } = await supabase
      .from('users')
      .update({ name: trimmed })
      .eq('id', userId);
    setLoading(false);

    if (error) {
      Alert.alert('Error', 'Could not save changes. Please try again.');
      return;
    }
    cache.set(`profile:${userId}`, { name: trimmed });
    cache.invalidate(`settings:${userId}`); // force settings to re-fetch fresh name
    setSaved(true);
    setTimeout(() => router.back(), 800);
  };

  const avatarColor = userId ? getAvatarColor(userId) : '#F97316';
  const initial = name.trim() ? name.trim()[0].toUpperCase() : email ? email[0].toUpperCase() : '?';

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
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* Avatar */}
        <View style={styles.avatarWrap}>
          <TouchableOpacity activeOpacity={0.8} style={styles.avatarTouchable}>
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.cameraBadge}>
              <Feather name="camera" size={13} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap camera to change photo</Text>
        </View>

        {/* Fields */}
        <View style={styles.fieldsCard}>
          {/* Name */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor="#4a4d58"
              autoCorrect={false}
              returnKeyType="done"
            />
          </View>

          <View style={styles.fieldDivider} />

          {/* Email */}
          <View style={styles.fieldBlock}>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => router.push('/(app)/change-email' as any)}>
                <Text style={styles.changeEmail}>Change Email</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={email}
              editable={false}
              selectTextOnFocus={false}
            />
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity
          style={[styles.saveBtn, (loading || saved) && styles.saveBtnMuted]}
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={loading || saved}
        >
          <Text style={styles.saveBtnText}>
            {saved ? 'Saved' : loading ? 'Saving…' : 'Save Changes'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },

  // Avatar
  avatarWrap: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarTouchable: {
    position: 'relative',
    marginBottom: 10,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0a0a0f',
  },
  avatarHint: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
  },

  // Fields
  fieldsCard: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    overflow: 'hidden',
    marginBottom: 24,
  },
  fieldBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#1e2028',
    marginHorizontal: 16,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  fieldLabel: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginBottom: 6,
  },
  changeEmail: {
    color: '#F97316',
    fontSize: 12,
    fontFamily: Fonts.semiBold,
    fontWeight: '600',
  },
  input: {
    color: '#fff',
    fontSize: 16,
    fontFamily: Fonts.regular,
    paddingVertical: 4,
  },
  inputDisabled: {
    color: '#4a4d58',
  },

  // Save button
  saveBtn: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnMuted: {
    backgroundColor: '#7a3a10',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
