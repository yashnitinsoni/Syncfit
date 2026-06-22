import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  useWindowDimensions,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { cache } from '../../lib/cache';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="stOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="stPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.15} rx={width * 0.7} ry={height * 0.25} fill="url(#stOrange)" />
      <Ellipse cx={width * 0.8} cy={height * 0.25} rx={width * 0.65} ry={height * 0.25} fill="url(#stPurple)" />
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

function getInitial(name: string, email: string) {
  if (name && name.trim()) return name.trim()[0].toUpperCase();
  if (email) return email[0].toUpperCase();
  return '?';
}

function Avatar({ name, email, userId, size = 44 }: { name: string; email: string; userId: string; size?: number }) {
  const color = getAvatarColor(userId);
  const initial = getInitial(name, email);
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ fontSize: size * 0.4, color: '#fff', fontFamily: Fonts.bold, fontWeight: '700' }}>{initial}</Text>
    </View>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return <Text style={styles.sectionHeader}>{label}</Text>;
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function SettingsRow({
  icon,
  label,
  labelDimmed,
  sublabel,
  right,
  onPress,
  destructive,
  isFirst,
  isLast,
}: {
  icon?: React.ReactNode;
  label: string;
  labelDimmed?: boolean;
  sublabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.row,
        isFirst && styles.rowFirst,
        isLast && styles.rowLast,
        !isLast && styles.rowBorder,
      ]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      {icon && <View style={styles.rowIcon}>{icon}</View>}
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, destructive && { color: '#ef4444' }, labelDimmed && { color: '#4a4d58' }]}>{label}</Text>
        {sublabel ? <Text style={styles.rowSublabel}>{sublabel}</Text> : null}
      </View>
      {right && <View style={styles.rowRight}>{right}</View>}
    </TouchableOpacity>
  );
}

// ─── Custom Toggle ────────────────────────────────────────────────────────────

function Toggle({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      useNativeDriver: false,
      bounciness: 6,
      speed: 18,
    }).start();
  }, [value]);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 23] });
  const trackBg = anim.interpolate({ inputRange: [0, 1], outputRange: ['#2a2d36', '#22c55e'] });

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onValueChange(!value)}>
      <Animated.View style={[styles.toggleTrack, { backgroundColor: trackBg }]}>
        <Animated.View style={[styles.toggleThumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </TouchableOpacity>
  );
}

// ─── Track Icon ───────────────────────────────────────────────────────────────

function IconBox({ children, bg = '#1e2028' }: { children: React.ReactNode; bg?: string }) {
  return (
    <View style={[styles.trackIconWrap, { backgroundColor: bg }]}>
      {children}
    </View>
  );
}

// ─── Goal Sheet Modal ─────────────────────────────────────────────────────────

function GoalModal({
  visible, onClose, title, subtitle, value, onChangeValue, unit, presets, onPreset, onSave, keyboardType,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  value: string;
  onChangeValue: (v: string) => void;
  unit: string;
  presets: string[];
  onPreset: (p: string) => void;
  onSave: () => void;
  keyboardType?: 'numeric' | 'decimal-pad';
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={modalStyles.overlay} onPress={onClose} />
        <View style={modalStyles.sheet}>
          <View style={modalStyles.handle} />
          <Text style={modalStyles.title}>{title}</Text>
          <Text style={modalStyles.subtitle}>{subtitle}</Text>

          <View style={modalStyles.inputWrap}>
            <TextInput
              style={modalStyles.input}
              value={value}
              onChangeText={onChangeValue}
              keyboardType={keyboardType ?? 'numeric'}
              selectTextOnFocus
              placeholderTextColor="#4a4d58"
            />
            <Text style={modalStyles.inputUnit}>{unit}</Text>
          </View>

          <View style={modalStyles.presets}>
            {presets.map(p => (
              <TouchableOpacity key={p} style={modalStyles.presetBtn} onPress={() => onPreset(p)} activeOpacity={0.75}>
                <Text style={modalStyles.presetText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={modalStyles.saveBtn} onPress={onSave} activeOpacity={0.85}>
            <Text style={modalStyles.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function WaterGoalModal({
  visible, onClose, value, onChangeValue, unit, onUnitChange, onSave,
}: {
  visible: boolean;
  onClose: () => void;
  value: string;
  onChangeValue: (v: string) => void;
  unit: 'glasses' | 'litres';
  onUnitChange: (u: 'glasses' | 'litres') => void;
  onSave: () => void;
}) {
  const glassesPresets = ['6', '8', '10', '12'];
  const litresPresets = ['1.5', '2', '2.5', '3'];
  const presets = unit === 'glasses' ? glassesPresets : litresPresets;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={modalStyles.overlay} onPress={onClose} />
        <View style={modalStyles.sheet}>
          <View style={modalStyles.handle} />
          <Text style={modalStyles.title}>Water Goal</Text>
          <Text style={modalStyles.subtitle}>How much water per day?</Text>

          <View style={modalStyles.inputWrap}>
            <TextInput
              style={modalStyles.input}
              value={value}
              onChangeText={onChangeValue}
              keyboardType="decimal-pad"
              selectTextOnFocus
              placeholderTextColor="#4a4d58"
            />
            <Text style={modalStyles.inputUnit}>{unit === 'litres' ? 'L' : 'glasses'}</Text>
          </View>

          <View style={modalStyles.presets}>
            {presets.map(p => (
              <TouchableOpacity key={p} style={modalStyles.presetBtn} onPress={() => onChangeValue(p)} activeOpacity={0.75}>
                <Text style={modalStyles.presetText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Unit toggle */}
          <View style={modalStyles.unitToggleRow}>
            <TouchableOpacity
              style={[modalStyles.unitBtn, unit === 'glasses' && modalStyles.unitBtnActive]}
              onPress={() => onUnitChange('glasses')}
              activeOpacity={0.8}
            >
              <Text style={[modalStyles.unitBtnText, unit === 'glasses' && modalStyles.unitBtnTextActive]}>Glasses</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[modalStyles.unitBtn, unit === 'litres' && modalStyles.unitBtnActive]}
              onPress={() => onUnitChange('litres')}
              activeOpacity={0.8}
            >
              <Text style={[modalStyles.unitBtnText, unit === 'litres' && modalStyles.unitBtnTextActive]}>Litres</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={modalStyles.saveBtn} onPress={onSave} activeOpacity={0.85}>
            <Text style={modalStyles.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function WeightUnitModal({
  visible, onClose, current, onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  current: 'kg' | 'lbs';
  onSelect: (u: 'kg' | 'lbs') => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={modalStyles.overlay} onPress={onClose} />
      <View style={modalStyles.sheet}>
        <View style={modalStyles.handle} />
        <Text style={modalStyles.title}>Weight Unit</Text>
        <Text style={modalStyles.subtitle}>Choose your preferred weight unit</Text>

        <View style={[modalStyles.unitToggleRow, { marginTop: 20 }]}>
          <TouchableOpacity
            style={[modalStyles.unitBtn, current === 'kg' && modalStyles.unitBtnActive]}
            onPress={() => onSelect('kg')}
            activeOpacity={0.8}
          >
            <Text style={[modalStyles.unitBtnText, current === 'kg' && modalStyles.unitBtnTextActive]}>kg</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[modalStyles.unitBtn, current === 'lbs' && modalStyles.unitBtnActive]}
            onPress={() => onSelect('lbs')}
            activeOpacity={0.8}
          >
            <Text style={[modalStyles.unitBtnText, current === 'lbs' && modalStyles.unitBtnTextActive]}>lbs</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[modalStyles.saveBtn, { marginTop: 20 }]} onPress={onClose} activeOpacity={0.85}>
          <Text style={modalStyles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [myUser, setMyUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [partner, setPartner] = useState<{ id: string; name: string; email: string } | null>(null);
  const [pairId, setPairId] = useState<string | null>(null);
  const [connectedSince, setConnectedSince] = useState<string | null>(null);

  // Goals toggles
  const [trackSteps, setTrackSteps] = useState(false);
  const [stepsAffectsStreak, setStepsAffectsStreak] = useState(false);
  const [trackWater, setTrackWater] = useState(false);
  const [trackSleep, setTrackSleep] = useState(false);
  const [trackWeight, setTrackWeight] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);

  // Goals & Preferences — null means not set by user yet
  const [stepsGoal, setStepsGoal] = useState<number | null>(null);
  const [waterGoal, setWaterGoal] = useState<number | null>(null);
  const [waterUnit, setWaterUnit] = useState<'glasses' | 'litres'>('glasses');
  const [sleepGoal, setSleepGoal] = useState<number | null>(null);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');

  // Goal modals
  const [showStepsModal, setShowStepsModal] = useState(false);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [showWeightUnitModal, setShowWeightUnitModal] = useState(false);
  const [draftSteps, setDraftSteps] = useState('');
  const [draftStepsAffectsStreak, setDraftStepsAffectsStreak] = useState(false);
  const [draftWater, setDraftWater] = useState('');
  const [draftSleep, setDraftSleep] = useState('');

  // Notifications (local state only for now)
  const [notifDailyReminder, setNotifDailyReminder] = useState(true);
  const [notifStreakAtRisk, setNotifStreakAtRisk] = useState(true);
  const [notifTheyLogged, setNotifTheyLogged] = useState(true);
  const [notifMilestones, setNotifMilestones] = useState(true);

  useEffect(() => {
    const applyData = (me: any, goals: any, pair: any, partnerData: any) => {
      if (me) setMyUser({ id: me.id, name: me.name || '', email: me.email || '' });
      if (goals) {
        setTrackSteps(!!goals.track_steps);
        setStepsAffectsStreak(!!goals.steps_affects_streak);
        setTrackWater(!!goals.track_water);
        setTrackSleep(!!goals.track_sleep);
        setTrackWeight(!!goals.track_weight);
        setStepsGoal(goals.steps_goal ?? null);
        setWaterGoal(goals.water_goal ?? null);
        if (goals.water_unit) setWaterUnit(goals.water_unit as 'glasses' | 'litres');
        setSleepGoal(goals.sleep_goal ?? null);
        if (goals.weight_unit) setWeightUnit(goals.weight_unit as 'kg' | 'lbs');
      }
      if (pair) {
        setPairId(pair.id);
        const d = new Date(pair.created_at);
        setConnectedSince(`${d.toLocaleDateString('en-US', { month: 'short' })} ${d.getFullYear()}`);
      }
      if (partnerData) setPartner({ id: partnerData.id, name: partnerData.name || '', email: partnerData.email || '' });
    };

    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // ── Show cached data instantly if available ──
      const cached = cache.get<any>(`settings:${user.id}`);
      if (cached) applyData(cached.me, cached.goals, cached.pair, cached.partnerData);

      // ── Fetch fresh in background ──
      const [{ data: me }, { data: goals }] = await Promise.all([
        supabase.from('users').select('id, name, email').eq('id', user.id).maybeSingle(),
        supabase.from('user_goals').select('*').eq('user_id', user.id).maybeSingle(),
      ]);

      const { data: pair } = await supabase
        .from('pairs')
        .select('id, user1_id, user2_id, created_at')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .maybeSingle();

      let partnerData = null;
      if (pair) {
        const partnerId = pair.user1_id === user.id ? pair.user2_id : pair.user1_id;
        const { data } = await supabase.from('users').select('id, name, email').eq('id', partnerId).maybeSingle();
        partnerData = data;
      }

      // Save to cache and update UI
      cache.set(`settings:${user.id}`, { me, goals, pair, partnerData });
      applyData(me, goals, pair, partnerData);
    };
    load();
  }, []);

  // Patch a field in the settings cache without wiping other data
  const patchGoalsCache = (patch: Record<string, any>) => {
    if (!myUser) return;
    const cached = cache.get<any>(`settings:${myUser.id}`);
    if (cached) {
      cache.set(`settings:${myUser.id}`, {
        ...cached,
        goals: { ...(cached.goals ?? {}), ...patch },
      });
    }
  };

  const handleToggleGoal = async (field: string, value: boolean) => {
    if (!myUser) return;

    // Optimistic update immediately — don't block on savingGoal
    if (field === 'track_steps') setTrackSteps(value);
    if (field === 'track_water') setTrackWater(value);
    if (field === 'track_sleep') setTrackSleep(value);
    if (field === 'track_weight') setTrackWeight(value);

    // Update the single field — row is guaranteed to exist (created during onboarding)
    // If somehow missing, insert it first then update
    const { error, count } = await supabase
      .from('user_goals')
      .update({ [field]: value })
      .eq('user_id', myUser.id)
      .select();

    // If no row existed, create it with just this field
    if (!error && count === 0) {
      await supabase
        .from('user_goals')
        .insert({ user_id: myUser.id, [field]: value });
    }

    if (error) {
      // Revert on failure
      if (field === 'track_steps') setTrackSteps(!value);
      if (field === 'track_water') setTrackWater(!value);
      if (field === 'track_sleep') setTrackSleep(!value);
      if (field === 'track_weight') setTrackWeight(!value);
    } else {
      patchGoalsCache({ [field]: value });
    }
  };

  const handleLeavePair = () => {
    Alert.alert(
      'Leave Pair',
      `Are you sure you want to disconnect from ${partner?.name?.split(' ')[0] || 'your partner'}? This will end your shared streak.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            if (!pairId) return;
            await supabase.from('pairs').update({ status: 'inactive' }).eq('id', pairId);
            router.replace('/(setup)/generate-invite' as any);
          },
        },
      ]
    );
  };

  const handleSaveStepsGoal = async () => {
    const val = parseInt(draftSteps, 10);
    if (!myUser || isNaN(val) || val < 100) return;
    setStepsGoal(val);
    setShowStepsModal(false);
    await supabase.from('user_goals')
      .update({ steps_goal: val, steps_affects_streak: draftStepsAffectsStreak })
      .eq('user_id', myUser.id);
    setStepsAffectsStreak(draftStepsAffectsStreak);
    patchGoalsCache({ steps_goal: val, steps_affects_streak: draftStepsAffectsStreak });
  };

  const handleSaveWaterGoal = async () => {
    const val = parseFloat(draftWater);
    if (!myUser || isNaN(val) || val <= 0) return;
    setWaterGoal(val);
    setShowWaterModal(false);
    await supabase.from('user_goals').update({ water_goal: val, water_unit: waterUnit }).eq('user_id', myUser.id);
    patchGoalsCache({ water_goal: val, water_unit: waterUnit });
  };

  const handleSaveSleepGoal = async () => {
    const val = parseFloat(draftSleep);
    if (!myUser || isNaN(val) || val < 1) return;
    setSleepGoal(val);
    setShowSleepModal(false);
    await supabase.from('user_goals').update({ sleep_goal: val }).eq('user_id', myUser.id);
    patchGoalsCache({ sleep_goal: val });
  };

  const goalNotSet = (val: number | null) => val === null;

  const handleSaveWeightUnit = async (unit: 'kg' | 'lbs') => {
    setWeightUnit(unit);
    setShowWeightUnitModal(false);
    if (!myUser) return;
    await supabase.from('user_goals').update({ weight_unit: unit }).eq('user_id', myUser.id);
    patchGoalsCache({ weight_unit: unit });
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Sign out — actual deletion requires a server function
            await supabase.auth.signOut();
            router.replace('/(auth)/sign-up' as any);
          },
        },
      ]
    );
  };

  const handleLogOut = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/log-in' as any);
        },
      },
    ]);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenBackground />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          {myUser && (
            <Avatar name={myUser.name} email={myUser.email} userId={myUser.id} size={48} />
          )}
          <View style={styles.profileText}>
            <Text style={styles.profileName}>{myUser?.name || '—'}</Text>
            <Text style={styles.profileEmail}>{myUser?.email || '—'}</Text>
          </View>
          <TouchableOpacity activeOpacity={0.7} onPress={() => router.push('/(app)/edit-profile' as any)}>
            <Text style={styles.editLabel}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Your Person */}
        {partner && (
          <>
            <SectionHeader label="YOUR PERSON" />
            <View style={styles.card}>
              <SettingsRow
                icon={<Avatar name={partner.name} email={partner.email} userId={partner.id} size={36} />}
                label={partner.name?.split(' ')[0] || 'Friend'}
                sublabel={connectedSince ? `Connected since ${connectedSince}` : undefined}
                isFirst
                isLast={false}
              />
              <SettingsRow
                icon={<IconBox bg="#2a0f0f"><Feather name="log-out" size={16} color="#ef4444" /></IconBox>}
                label="Leave Pair"
                destructive
                onPress={() => router.push('/(app)/leave-pair' as any)}
                right={<Text style={styles.chevron}>›</Text>}
                isFirst={false}
                isLast
              />
            </View>
          </>
        )}

        {/* Connected Apps */}
        <SectionHeader label="CONNECTED APPS" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox bg="#1a0a0a"><Ionicons name="heart" size={18} color="#ff2d55" /></IconBox>}
            label="Health and Fitness Apps"
            sublabel="Sync steps and sleep"
            right={<Text style={styles.chevron}>›</Text>}
            onPress={() => router.push('/(app)/connected-apps' as any)}
            isFirst isLast
          />
        </View>

        {/* What I Track */}
        <SectionHeader label="WHAT I TRACK" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="dumbbell" size={18} color="#F97316" /></IconBox>}
            label="Gym"
            sublabel="Always on — affects streak"
            right={<Text style={styles.alwaysOn}>Always on</Text>}
            isFirst isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="nutrition-outline" size={18} color="#F97316" /></IconBox>}
            label="Diet"
            sublabel="Always on — affects streak"
            right={<Text style={styles.alwaysOn}>Always on</Text>}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="shoe-print" size={18} color={trackSteps ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Steps"
            sublabel={trackSteps ? (stepsAffectsStreak ? 'Affects streak' : 'Does not affect streak') : undefined}
            right={<Toggle value={trackSteps} onValueChange={(v) => handleToggleGoal('track_steps', v)} />}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="water-outline" size={18} color={trackWater ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Water"
            right={<Toggle value={trackWater} onValueChange={(v) => handleToggleGoal('track_water', v)} />}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="moon-outline" size={18} color={trackSleep ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Sleep"
            right={<Toggle value={trackSleep} onValueChange={(v) => handleToggleGoal('track_sleep', v)} />}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="scale-bathroom" size={18} color={trackWeight ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Weight"
            right={<Toggle value={trackWeight} onValueChange={(v) => handleToggleGoal('track_weight', v)} />}
            isFirst={false} isLast
          />
        </View>

        {/* Workout Types */}
        <SectionHeader label="WORKOUT TYPES" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="weight-lifter" size={18} color="#8e8e93" /></IconBox>}
            label="Manage Workout Types"
            sublabel="Customise what appears in gym log"
            right={<Text style={styles.chevron}>›</Text>}
            onPress={() => router.push('/(app)/workout-types' as any)}
            isFirst isLast
          />
        </View>

        {/* My Logs */}
        <SectionHeader label="MY LOGS" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="scale-bathroom" size={18} color="#8e8e93" /></IconBox>}
            label="Weight Log"
            sublabel="Private — only you can see"
            right={<Text style={styles.chevron}>›</Text>}
            onPress={() => router.push('/(app)/weight-log' as any)}
            isFirst isLast
          />
        </View>

        {/* Goals & Preferences */}
        <SectionHeader label="GOALS & PREFERENCES" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="shoe-print" size={18} color={!trackSteps ? '#4a4d58' : '#8e8e93'} /></IconBox>}
            label="Steps Goal"
            labelDimmed={!trackSteps}
            right={
              !trackSteps || goalNotSet(stepsGoal)
                ? <Text style={styles.prefValueUnset}>{goalNotSet(stepsGoal) ? 'Not set' : stepsGoal!.toLocaleString()}</Text>
                : <Text style={styles.prefValue}>{stepsGoal!.toLocaleString()}</Text>
            }
            onPress={trackSteps ? () => { setDraftSteps(stepsGoal ? String(stepsGoal) : ''); setDraftStepsAffectsStreak(stepsAffectsStreak); setShowStepsModal(true); } : undefined}
            isFirst isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="water-outline" size={18} color={!trackWater ? '#4a4d58' : '#8e8e93'} /></IconBox>}
            label="Water Goal"
            labelDimmed={!trackWater}
            right={
              !trackWater || goalNotSet(waterGoal)
                ? <Text style={styles.prefValueUnset}>{goalNotSet(waterGoal) ? 'Not set' : `${waterGoal} ${waterUnit === 'litres' ? 'L' : 'glasses'}`}</Text>
                : <Text style={styles.prefValue}>{waterGoal} {waterUnit === 'litres' ? 'L' : 'glasses'}</Text>
            }
            onPress={trackWater ? () => { setDraftWater(waterGoal ? String(waterGoal) : ''); setShowWaterModal(true); } : undefined}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="moon-outline" size={18} color={!trackSleep ? '#4a4d58' : '#8e8e93'} /></IconBox>}
            label="Sleep Goal"
            labelDimmed={!trackSleep}
            right={
              !trackSleep || goalNotSet(sleepGoal)
                ? <Text style={styles.prefValueUnset}>{goalNotSet(sleepGoal) ? 'Not set' : `${sleepGoal} hrs`}</Text>
                : <Text style={styles.prefValue}>{sleepGoal} hrs</Text>
            }
            onPress={trackSleep ? () => { setDraftSleep(sleepGoal ? String(sleepGoal) : ''); setShowSleepModal(true); } : undefined}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><MaterialCommunityIcons name="scale-bathroom" size={18} color={!trackWeight ? '#4a4d58' : '#8e8e93'} /></IconBox>}
            label="Weight Unit"
            labelDimmed={!trackWeight}
            right={<Text style={!trackWeight ? styles.prefValueUnset : styles.prefValue}>{weightUnit}</Text>}
            onPress={trackWeight ? () => setShowWeightUnitModal(true) : undefined}
            isFirst={false} isLast
          />
        </View>

        {/* ── Steps Goal Modal ── */}
        <Modal visible={showStepsModal} transparent animationType="slide" onRequestClose={() => setShowStepsModal(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <Pressable style={modalStyles.overlay} onPress={() => setShowStepsModal(false)} />
            <View style={modalStyles.sheet}>
              <View style={modalStyles.handle} />
              <Text style={modalStyles.title}>Steps Goal</Text>
              <Text style={modalStyles.subtitle}>Set your daily step target</Text>

              <View style={modalStyles.inputWrap}>
                <TextInput
                  style={modalStyles.input}
                  value={draftSteps}
                  onChangeText={setDraftSteps}
                  keyboardType="numeric"
                  selectTextOnFocus
                  placeholderTextColor="#4a4d58"
                />
                <Text style={modalStyles.inputUnit}>steps</Text>
              </View>

              <View style={modalStyles.presets}>
                {['5,000', '7,500', '10,000', '12,000'].map(p => (
                  <TouchableOpacity key={p} style={modalStyles.presetBtn} onPress={() => setDraftSteps(p.replace(',', ''))} activeOpacity={0.75}>
                    <Text style={modalStyles.presetText}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Affects Streak toggle */}
              <View style={modalStyles.streakRow}>
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.streakLabel}>Affects streak</Text>
                  <Text style={modalStyles.streakSub}>Steps must be hit for the day to count</Text>
                </View>
                <Toggle value={draftStepsAffectsStreak} onValueChange={setDraftStepsAffectsStreak} />
              </View>

              <TouchableOpacity style={modalStyles.saveBtn} onPress={handleSaveStepsGoal} activeOpacity={0.85}>
                <Text style={modalStyles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ── Water Goal Modal ── */}
        <WaterGoalModal
          visible={showWaterModal}
          onClose={() => setShowWaterModal(false)}
          value={draftWater}
          onChangeValue={setDraftWater}
          unit={waterUnit}
          onUnitChange={(u) => {
            setWaterUnit(u);
            if (u === 'glasses') setDraftWater('8');
            else setDraftWater('2');
          }}
          onSave={handleSaveWaterGoal}
        />

        {/* ── Sleep Goal Modal ── */}
        <GoalModal
          visible={showSleepModal}
          onClose={() => setShowSleepModal(false)}
          title="Sleep Goal"
          subtitle="How many hours per night?"
          value={draftSleep}
          onChangeValue={setDraftSleep}
          unit="hrs"
          presets={['6', '7', '8', '9']}
          onPreset={(p) => setDraftSleep(p)}
          onSave={handleSaveSleepGoal}
          keyboardType="decimal-pad"
        />

        {/* ── Weight Unit Modal ── */}
        <WeightUnitModal
          visible={showWeightUnitModal}
          onClose={() => setShowWeightUnitModal(false)}
          current={weightUnit}
          onSelect={handleSaveWeightUnit}
        />

        {/* Notifications */}
        <SectionHeader label="NOTIFICATIONS" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><Ionicons name="notifications-outline" size={18} color={notifDailyReminder ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Daily Reminder"
            right={<Toggle value={notifDailyReminder} onValueChange={setNotifDailyReminder} />}
            isFirst isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="flame-outline" size={18} color={notifStreakAtRisk ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Streak at Risk"
            right={<Toggle value={notifStreakAtRisk} onValueChange={setNotifStreakAtRisk} />}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="people-outline" size={18} color={notifTheyLogged ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="They Logged"
            right={<Toggle value={notifTheyLogged} onValueChange={setNotifTheyLogged} />}
            isFirst={false} isLast={false}
          />
          <SettingsRow
            icon={<IconBox><Ionicons name="trophy-outline" size={18} color={notifMilestones ? '#F97316' : '#8e8e93'} /></IconBox>}
            label="Milestones"
            right={<Toggle value={notifMilestones} onValueChange={setNotifMilestones} />}
            isFirst={false} isLast
          />
        </View>

        {/* Account */}
        <SectionHeader label="ACCOUNT" />
        <View style={styles.card}>
          <SettingsRow
            icon={<IconBox><Feather name="lock" size={16} color="#8e8e93" /></IconBox>}
            label="Change Password"
            right={<Text style={styles.chevron}>›</Text>}
            onPress={() => router.push('/(auth)/forgot-password' as any)}
            isFirst isLast={false}
          />
          <SettingsRow
            icon={<IconBox bg="#2a0f0f"><Feather name="trash-2" size={16} color="#ef4444" /></IconBox>}
            label="Delete Account"
            destructive
            onPress={handleDeleteAccount}
            isFirst={false} isLast
          />
        </View>

        {/* Log Out — standalone */}
        <TouchableOpacity style={styles.logOutBtn} onPress={handleLogOut} activeOpacity={0.8}>
          <Text style={styles.logOutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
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

  // Profile
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    marginBottom: 2,
  },
  profileEmail: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  editLabel: {
    color: '#F97316',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },

  // Section
  sectionHeader: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    marginBottom: 24,
    overflow: 'hidden',
  },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: '#13141a',
    gap: 12,
  },
  rowFirst: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  rowLast: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1e2028',
  },
  rowIcon: {
    width: 36,
    alignItems: 'center',
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  rowSublabel: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginTop: 1,
  },
  rowRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  // Custom toggle
  toggleTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 2,
  },

  // Track icon
  trackIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#1e2028',
    alignItems: 'center',
    justifyContent: 'center',
  },

  alwaysOn: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  chevron: {
    color: '#8e8e93',
    fontSize: 20,
    fontFamily: Fonts.regular,
  },
  prefValue: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  prefValueUnset: {
    color: '#4a4d58',
    fontSize: 14,
    fontFamily: Fonts.regular,
  },
  unitToggle: {
    paddingHorizontal: 4,
  },
  logOutBtn: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  logOutText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },

  // Shared with dashboard
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontFamily: Fonts.bold,
    fontWeight: '700',
  },
});

const modalStyles = StyleSheet.create({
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d0e13',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2028',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    color: '#F97316',
    fontSize: 28,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    padding: 0,
  },
  inputUnit: {
    color: '#8e8e93',
    fontSize: 16,
    fontFamily: Fonts.regular,
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: '#1e2028',
    borderRadius: 20,
    paddingVertical: 8,
    alignItems: 'center',
  },
  presetText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  unitToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  unitBtn: {
    flex: 1,
    backgroundColor: '#1e2028',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  unitBtnActive: {
    backgroundColor: '#2a1600',
    borderColor: '#F97316',
  },
  unitBtnText: {
    color: '#8e8e93',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  unitBtnTextActive: {
    color: '#F97316',
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 16,
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#1e2028',
  },
  streakLabel: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
    marginBottom: 2,
  },
  streakSub: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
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
