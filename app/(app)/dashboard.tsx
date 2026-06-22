import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import Svg, {
  Defs, RadialGradient, Stop, Ellipse, Circle, Path, Rect,
} from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { cache } from '../../lib/cache';

// ─── Helpers ────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#F97316', '#6366F1', '#ec4899', '#14b8a6', '#f59e0b', '#8b5cf6', '#ef4444', '#22c55e'];

function getAvatarColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitial(name: string, email: string) {
  if (name && name.trim()) return name.trim()[0].toUpperCase();
  if (email) return email[0].toUpperCase();
  return '?';
}

function Avatar({ name, email, userId, size = 40 }: { name: string; email: string; userId: string; size?: number }) {
  const color = getAvatarColor(userId);
  const initial = getInitial(name, email);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{initial}</Text>
    </View>
  );
}

// ─── Background ─────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="dbOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.14" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.05" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="dbPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* Orange — left side, upper area */}
      <Ellipse cx={width * 0.25} cy={height * 0.28} rx={width * 0.75} ry={height * 0.32} fill="url(#dbOrange)" />
      {/* Indigo — right side, upper area */}
      <Ellipse cx={width * 0.75} cy={height * 0.28} rx={width * 0.75} ry={height * 0.32} fill="url(#dbPurple)" />
    </Svg>
  );
}

// ─── Streak Ring ─────────────────────────────────────────────────────────────

function StreakRing({ streak, size }: { streak: number; size: number }) {
  const r = size * 0.38;
  const cx = size / 2;
  const cy = size / 2;
  const sw = 1.5;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* Left half — orange */}
        <Circle cx={cx} cy={cy} r={r} fill="none"
          stroke="#F97316" strokeWidth={sw}
          strokeDasharray={`${Math.PI * r} ${Math.PI * r}`}
          strokeDashoffset={-(Math.PI * r)}
          strokeLinecap="butt"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
        {/* Right half — indigo */}
        <Circle cx={cx} cy={cy} r={r} fill="none"
          stroke="#6366F1" strokeWidth={sw}
          strokeDasharray={`${Math.PI * r} ${Math.PI * r}`}
          strokeDashoffset={0}
          strokeLinecap="butt"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
      </Svg>
      <Text style={[styles.streakNumber, { fontSize: r * 1.1 }]}>{streak}</Text>
    </View>
  );
}

// ─── Weekly Dots ─────────────────────────────────────────────────────────────

// null = future, true = completed, false = missed
function WeekDots({ color, active }: { color: string; active: (boolean | null)[] }) {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <View style={styles.weekDotsRow}>
      {days.map((d, i) => {
        const state = active[i]; // true | false | null
        return (
          <View key={i} style={styles.weekDotCol}>
            <Text style={[styles.weekDayLabel, { color }]}>{d}</Text>
            {state === true ? (
              <View style={[styles.weekDot, { backgroundColor: color }]} />
            ) : state === false ? (
              <Text style={[styles.weekDotX, { color }]}>×</Text>
            ) : (
              <View style={[styles.weekDot, styles.weekDotEmpty]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

// ─── Activity Icon ────────────────────────────────────────────────────────────

const ACTIVITY_EMOJIS: Record<string, string> = {
  'Gym':   '🏋️',
  'Diet':  '🥗',
  'Steps': '🚶',
  'Water': '💧',
  'Sleep': '🌙',
};

function ActivityIcon({ label, done, size }: { label: string; done: boolean; size: number }) {
  const emoji = ACTIVITY_EMOJIS[label] ?? '⚡';
  return (
    <View style={styles.activityIconWrap}>
      <View style={[styles.activityIconCircle, done && styles.activityIconCircleDone, { width: size, height: size, borderRadius: size * 0.22 }]}>
        <Text style={[styles.activityEmoji, { fontSize: size * 0.48 }]}>{emoji}</Text>
      </View>
      <Text style={[styles.activityLabel, done && styles.activityLabelDone]}>{label}</Text>
    </View>
  );
}

// ─── Bottom Tab Bar ───────────────────────────────────────────────────────────


// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [myUser, setMyUser] = useState<{ name: string; email: string; id: string } | null>(null);
  const [partner, setPartner] = useState<{ name: string; email: string; id: string } | null>(null);
  const [myActivities, setMyActivities] = useState<{ emoji: string; label: string; done: boolean }[]>([]);
  const [partnerActivities, setPartnerActivities] = useState<{ emoji: string; label: string; done: boolean }[]>([]);

  // Weight log modal
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [weightValue, setWeightValue] = useState('');
  const [weightSaving, setWeightSaving] = useState(false);
  const [trackWeight, setTrackWeight] = useState(false);

  const buildActivities = (goals: any) => {
    const list = [];
    list.push({ label: 'Gym', done: false });
    list.push({ label: 'Diet', done: false });
    if (goals?.track_steps) list.push({ label: 'Steps', done: false });
    if (goals?.track_water) list.push({ label: 'Water', done: false });
    if (goals?.track_sleep) list.push({ label: 'Sleep', done: false });
    return list;
  };

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // ── Apply cache instantly to avoid flash of "Friend" ──
        const cached = cache.get<any>(`dashboard:${user.id}`);
        if (cached) {
          if (cached.me) setMyUser(cached.me);
          if (cached.myGoals) {
            setMyActivities(buildActivities(cached.myGoals));
            if (cached.myGoals.weight_unit) setWeightUnit(cached.myGoals.weight_unit);
            setTrackWeight(!!cached.myGoals.track_weight);
          }
          if (cached.partner) setPartner(cached.partner);
          if (cached.partnerGoals) setPartnerActivities(buildActivities(cached.partnerGoals));
          if (cached.lastWeight) setWeightValue(String(cached.lastWeight));
        }

        // ── Fetch fresh in background ──
        const [{ data: me }, { data: myGoals }] = await Promise.all([
          supabase.from('users').select('id, name, email').eq('id', user.id).maybeSingle(),
          supabase.from('user_goals').select('*').eq('user_id', user.id).maybeSingle(),
        ]);

        if (me) setMyUser({ id: me.id, name: me.name || '', email: me.email || '' });
        setMyActivities(buildActivities(myGoals));
        if (myGoals?.weight_unit) setWeightUnit(myGoals.weight_unit as 'kg' | 'lbs');
        setTrackWeight(!!myGoals?.track_weight);

        const { data: lastWeightData } = await supabase
          .from('weight_logs')
          .select('weight_value')
          .eq('user_id', user.id)
          .order('logged_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (lastWeightData) setWeightValue(String(lastWeightData.weight_value));

        const { data: pair } = await supabase
          .from('pairs')
          .select('user1_id, user2_id')
          .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
          .eq('status', 'active')
          .maybeSingle();

        let partner = null;
        let partnerGoals = null;
        if (pair) {
          const partnerId = pair.user1_id === user.id ? pair.user2_id : pair.user1_id;
          const [{ data: partnerData }, { data: pGoals }] = await Promise.all([
            supabase.from('users').select('id, name, email').eq('id', partnerId).maybeSingle(),
            supabase.from('user_goals').select('*').eq('user_id', partnerId).maybeSingle(),
          ]);
          if (partnerData) {
            partner = { id: partnerData.id, name: partnerData.name || '', email: partnerData.email || '' };
            setPartner(partner);
          }
          partnerGoals = pGoals;
          setPartnerActivities(buildActivities(pGoals));
        }

        // Save to cache for next visit
        cache.set(`dashboard:${user.id}`, {
          me: me ? { id: me.id, name: me.name || '', email: me.email || '' } : null,
          myGoals,
          partner,
          partnerGoals,
          lastWeight: lastWeightData?.weight_value ?? null,
        });

        // ── Prefetch settings cache so opening settings is instant ──
        if (!cache.get(`settings:${user.id}`)) {
          const { data: pairData } = await supabase
            .from('pairs')
            .select('id, user1_id, user2_id')
            .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
            .eq('status', 'active')
            .maybeSingle();
          cache.set(`settings:${user.id}`, {
            me: me ? { id: me.id, name: me.name || '', email: me.email || '' } : null,
            goals: myGoals,
            pair: pairData ?? null,
            partnerData: partner,
          });
        }
      };
      load();
    }, [])
  );

  const handleSaveWeight = async () => {
    const val = parseFloat(weightValue);
    if (isNaN(val) || val <= 0 || !myUser || weightSaving) return;
    setWeightSaving(true);
    const today = new Date().toISOString().split('T')[0];
    await supabase.from('weight_logs').upsert(
      { user_id: myUser.id, logged_date: today, weight_value: val },
      { onConflict: 'user_id,logged_date' }
    );
    setWeightSaving(false);
    setShowWeightModal(false);
  };

  // Mock streak data — real data comes in check-in phase
  const myStreak = 7;
  const partnerStreak = 10;
  const togetherStreak = 7;
  // true=done, false=missed, null=future
  const myWeek: (boolean | null)[] = [true, false, true, true, null, null, null];
  const partnerWeek: (boolean | null)[] = [true, true, true, true, true, true, null];

  const today = new Date();
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const dateStr = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const usableHeight = screenHeight - insets.top - insets.bottom - 90;
  const ringSize = Math.round(usableHeight * 0.27);
  const indFontSize = Math.round(ringSize * 0.23);
  // Scale factor based on iPhone 14 (812pt) as baseline
  const scale = screenHeight / 812;
  // Activity icons: size based on 5 slots across full width with padding and gaps
  const iconRowPadding = 20;
  const iconGap = 8;
  const iconSlots = 5;
  const activityIconSize = Math.floor((screenWidth - iconRowPadding * 2 - iconGap * (iconSlots - 1)) / iconSlots);
  // Avatar and text scale
  const avatarSize = Math.round(28 * scale);
  const cardNameSize = Math.round(14 * scale);
  const cardSubSize = Math.round(11 * scale);

  return (
    <View style={styles.root}>
      <ScreenBackground />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* TOP SECTION */}
        <View style={[styles.topSection, { paddingTop: insets.top + 6 }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.dateText}>{dayName}, {dateStr}</Text>
              <Text style={styles.headerTitle}>Keep the streak 🔥</Text>
            </View>
            <TouchableOpacity style={styles.settingsBtn} activeOpacity={0.7} onPress={() => router.push('/(app)/settings' as any)}>
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>
          </View>

          {/* Streak Section — fills remaining space */}
          <View style={styles.streakSection}>
            <StreakRing streak={togetherStreak} size={ringSize} />
            <Text style={styles.togetherLabel}>TOGETHER</Text>
            <Text style={styles.togetherBest}>best {togetherStreak} days</Text>

            {/* Individual streaks */}
            <View style={styles.individualRow}>
              <View style={styles.individualColLeft}>
                <Text style={[styles.individualName, { color: '#F97316' }]}>{myUser?.name?.split(' ')[0].toUpperCase() || 'YOU'}</Text>
                <Text style={[styles.individualStreak, { color: '#F97316', fontSize: indFontSize }]}>{myStreak}</Text>
                <Text style={styles.individualBest}>best {myStreak}</Text>
                <WeekDots color="#F97316" active={myWeek} />
              </View>
              <View style={styles.individualDivider} />
              <View style={styles.individualColRight}>
                <Text style={[styles.individualName, { color: '#6366F1' }]}>{partner?.name?.split(' ')[0].toUpperCase() || 'FRIEND'}</Text>
                <Text style={[styles.individualStreak, { color: '#6366F1', fontSize: indFontSize }]}>{partnerStreak}</Text>
                <Text style={styles.individualBest}>best {partnerStreak}</Text>
                <WeekDots color="#6366F1" active={partnerWeek} />
              </View>
            </View>
          </View>
        </View>{/* end topSection */}

        {/* My Card */}
        <View style={styles.userCard}>
          <View style={[styles.userCardHeader, { paddingVertical: Math.round(8 * scale) }]}>
            <TouchableOpacity onPress={() => trackWeight && setShowWeightModal(true)} activeOpacity={0.8}>
              {myUser ? (
                <Avatar name={myUser.name} email={myUser.email} userId={myUser.id} size={avatarSize} />
              ) : (
                <View style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: '#F97316' }]}>
                  <Text style={[styles.avatarText, { fontSize: avatarSize * 0.4 }]}>Y</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onLongPress={() => trackWeight && setShowWeightModal(true)}
              delayLongPress={400}
              activeOpacity={1}
            >
              <Text style={[styles.userCardName, { fontSize: cardNameSize }]}>{myUser?.name || 'You'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.userCardDivider} />
          <View style={[styles.activitiesRow, { paddingBottom: Math.round(6 * scale) }]}>
            {Array.from({ length: iconSlots }).map((_, i) => {
              const a = myActivities[i];
              return a
                ? <ActivityIcon key={i} label={a.label} done={a.done} size={activityIconSize} />
                : <View key={i} style={{ width: activityIconSize }} />;
            })}
          </View>
        </View>

        {/* Partner Card */}
        <View style={[styles.userCard, { marginBottom: 0 }]}>
          <View style={[styles.userCardHeader, { paddingVertical: Math.round(8 * scale) }]}>
            {partner ? (
              <Avatar name={partner.name} email={partner.email} userId={partner.id} size={avatarSize} />
            ) : (
              <View style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: '#6366F1' }]}>
                <Text style={[styles.avatarText, { fontSize: avatarSize * 0.4 }]}>F</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.userCardName, { fontSize: cardNameSize }]}>{partner?.name || 'Friend'}</Text>
              <Text style={[styles.partnerActivity, { fontSize: cardSubSize }]}>logged Diet · 12 mins ago</Text>
            </View>
            <TouchableOpacity style={styles.reactionBtn} activeOpacity={0.7}>
              <Text style={styles.reactionEmoji}>👊</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.userCardDivider, { backgroundColor: '#6366F1', height: 2 }]} />
          <View style={[styles.activitiesRow, { paddingBottom: Math.round(6 * scale) }]}>
            {Array.from({ length: iconSlots }).map((_, i) => {
              const a = partnerActivities[i];
              return a
                ? <ActivityIcon key={i} label={a.label} done={a.done} size={activityIconSize} />
                : <View key={i} style={{ width: activityIconSize }} />;
            })}
          </View>
        </View>
      </ScrollView>

      {/* Log Weight Modal */}
      <Modal visible={showWeightModal} transparent animationType="slide" onRequestClose={() => setShowWeightModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <Pressable style={wStyles.overlay} onPress={() => setShowWeightModal(false)} />
          <View style={wStyles.sheet}>
            <View style={wStyles.handle} />
            <Text style={wStyles.title}>Log Weight</Text>
            <Text style={wStyles.subtitle}>Quick entry — only you can see this</Text>

            <View style={wStyles.inputRow}>
              <TextInput
                style={wStyles.input}
                value={weightValue}
                onChangeText={setWeightValue}
                keyboardType="decimal-pad"
                selectTextOnFocus
                autoFocus={false}
                placeholderTextColor="#4a4d58"
                placeholder="0.0"
              />
              <View style={wStyles.unitStack}>
                <TouchableOpacity
                  style={[wStyles.unitBtn, weightUnit === 'kg' && wStyles.unitBtnActive]}
                  onPress={() => setWeightUnit('kg')}
                  activeOpacity={0.8}
                >
                  <Text style={[wStyles.unitBtnText, weightUnit === 'kg' && wStyles.unitBtnTextActive]}>kg</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[wStyles.unitBtn, weightUnit === 'lbs' && wStyles.unitBtnActive]}
                  onPress={() => setWeightUnit('lbs')}
                  activeOpacity={0.8}
                >
                  <Text style={[wStyles.unitBtnText, weightUnit === 'lbs' && wStyles.unitBtnTextActive]}>lbs</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={wStyles.saveBtn} onPress={handleSaveWeight} activeOpacity={0.85} disabled={weightSaving}>
              <Text style={wStyles.saveBtnText}>{weightSaving ? 'Saving…' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
  },
  topSection: {
    flexDirection: 'column',
    paddingBottom: 4,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    color: '#888',
    fontFamily: Fonts.regular,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  settingsIcon: {
    fontSize: 20,
  },

  // Streak Section (no card — floats on background)
  streakSection: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  streakGlow: {
    position: 'absolute',
    top: -60,
    alignSelf: 'center',
  },
  streakNumber: {
    fontSize: 56,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
    letterSpacing: -2,
  },
  togetherLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: 6,
    fontFamily: Fonts.semiBold,
  },
  togetherBest: {
    fontSize: 11,
    color: '#555',
    fontFamily: Fonts.regular,
    marginBottom: 16,
    marginTop: 1,
  },
  individualRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 10,
  },
  individualColLeft: {
    flex: 1,
    alignItems: 'flex-end',
    paddingRight: 10,
  },
  individualColRight: {
    flex: 1,
    alignItems: 'flex-start',
    paddingLeft: 10,
  },
  individualDivider: {
    width: 1,
    height: 80,
    backgroundColor: '#1a1d26',
    marginHorizontal: 4,
  },
  individualName: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    letterSpacing: 1.5,
    fontFamily: Fonts.semiBold,
    marginBottom: 4,
  },
  individualStreak: {
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -1,
  },
  individualBest: {
    fontSize: 10,
    color: '#888',
    fontFamily: Fonts.regular,
    marginBottom: 10,
  },
  weekDotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  weekDotCol: {
    alignItems: 'center',
  },
  weekDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  weekDotEmpty: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#2a2d36',
  },
  weekDotX: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 10,
    width: 10,
    height: 10,
    textAlign: 'center',
    marginTop: 1,
  },
  weekDayLabel: {
    fontSize: 8,
    color: '#444',
    fontFamily: Fonts.regular,
    marginBottom: 3,
    letterSpacing: 0.3,
  },

  // Section label
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  sectionLabelLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#2a2d36',
  },
  sectionLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '600',
    letterSpacing: 2,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
    paddingHorizontal: 12,
  },

  // User Cards
  userCard: {
    marginBottom: 4,
  },
  userCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 0,
    paddingVertical: 2,
  },
  userCardName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
    letterSpacing: -0.4,
  },
  partnerActivity: {
    fontSize: 11,
    color: '#555',
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  userCardDivider: {
    height: 1,
    backgroundColor: '#1a1d26',
    marginBottom: 8,
  },
  activitiesRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },

  // Activity Icons
  activityIconWrap: {
    alignItems: 'center',
    gap: 6,
  },
  activityIconCircle: {
    backgroundColor: '#0d0e13',
    borderWidth: 1,
    borderColor: '#1a1d26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityIconCircleDone: {
    backgroundColor: '#1a2a1a',
    borderColor: '#2a4a2a',
  },
  activityEmoji: {
    fontSize: 28,
  },
  activityLabel: {
    fontSize: 10,
    color: '#555',
    fontFamily: Fonts.regular,
  },
  activityLabelDone: {
    color: '#4ade80',
  },

  // Reaction
  reactionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1a1d26',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionEmoji: {
    fontSize: 16,
  },

  // Avatar
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },

  // Tab Bar
});

const wStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    backgroundColor: '#13141a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: '#1e2028',
    borderBottomWidth: 0,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3a3d48',
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitle: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: '#0d0e13',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2028',
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: '#F97316',
    fontSize: 32,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  unitStack: {
    gap: 6,
  },
  unitBtn: {
    backgroundColor: '#1e2028',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 52,
  },
  unitBtnActive: {
    backgroundColor: '#F97316',
  },
  unitBtnText: {
    color: '#8e8e93',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  unitBtnTextActive: {
    color: '#fff',
  },
  saveBtn: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
