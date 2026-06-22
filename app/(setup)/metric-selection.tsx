import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { Spinner } from '../../components/Spinner';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useRef, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';


// ── Toggle ────────────────────────────────────────────────────────────────────
function Toggle({ value, onValueChange, hasGoal }: { value: boolean; onValueChange: (v: boolean) => void; hasGoal?: boolean }) {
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
  const onColor = hasGoal ? '#F97316' : '#3a7ca5';
  const trackBg = anim.interpolate({ inputRange: [0, 1], outputRange: ['#2a2d36', onColor] });
  return (
    <Pressable onPress={() => onValueChange(!value)}>
      <Animated.View style={[styles.toggleTrack, { backgroundColor: trackBg }]}>
        <Animated.View style={[styles.toggleThumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

// ── Background ────────────────────────────────────────────────────────────────
function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="msOrange" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F97316" stopOpacity="0.10" />
            <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.02" />
            <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="msPurple" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#6366F1" stopOpacity="0.07" />
            <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.015" />
            <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={width * 0.1} cy={height * 0.2} rx={width * 0.7} ry={height * 0.28} fill="url(#msOrange)" />
        <Ellipse cx={width * 0.9} cy={height * 0.65} rx={width * 0.65} ry={height * 0.28} fill="url(#msPurple)" />
      </Svg>
    </View>
  );
}

// ── Chip ──────────────────────────────────────────────────────────────────────
function ChipRow({
  options,
  formatter,
  customKeyboard,
  customPlaceholder,
  onCommit,
  initialValue,
  initialCustom,
}: {
  options: (string | number)[];
  formatter?: (v: string | number) => string;
  customKeyboard?: 'number-pad' | 'decimal-pad';
  customPlaceholder?: string;
  onCommit: (v: string | number | null, custom: string) => void;
  initialValue?: string | number | null;
  initialCustom?: string;
}) {
  const [selected, setSelected] = useState<string | number | null>(initialValue ?? null);
  const [customMode, setCustomMode] = useState(!!(initialCustom && !initialValue));
  const [customVal, setCustomVal] = useState(initialCustom ?? '');

  return (
    <View>
      <View style={styles.chipRow}>
        {options.map((opt) => {
          const label = formatter ? formatter(opt) : String(opt);
          const active = selected === opt;
          return (
            <Pressable
              key={String(opt)}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => {
                setSelected(opt);
                setCustomMode(false);
                setCustomVal('');
                onCommit(opt, '');
              }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {customMode ? (
        <TextInput
          style={[styles.customPill, styles.customPillActive, styles.customPillInput]}
          placeholder={customPlaceholder ?? 'Enter value'}
          placeholderTextColor="#F9731660"
          keyboardType={customKeyboard ?? 'number-pad'}
          value={customVal}
          onChangeText={(v) => { setCustomVal(v); onCommit(null, v); }}
          autoFocus
        />
      ) : (
        <Pressable
          style={styles.customPill}
          onPress={() => { setSelected(null); setCustomMode(true); onCommit(null, ''); }}
        >
          <Text style={styles.customPillText}>Custom</Text>
        </Pressable>
      )}
    </View>
  );
}

// ── Metric row ────────────────────────────────────────────────────────────────
function MetricRow({
  title,
  hint,
  enabled,
  onToggle,
  children,
  savedLabel,
  isLast,
}: {
  title: string;
  hint: string;
  enabled: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
  savedLabel?: string | null;
  isLast?: boolean;
}) {
  const hasGoal = !!(savedLabel);
  return (
    <View style={styles.metricOuter}>
      <View style={styles.metricTop}>
        <View style={styles.metricLabels}>
          <Text style={[styles.metricTitle, enabled && styles.metricTitleOn]}>{title}</Text>
          <Text style={[styles.metricHint, enabled && savedLabel ? styles.metricHintSaved : enabled && styles.metricHintOn]}>
            {enabled && savedLabel ? savedLabel : hint}
          </Text>
        </View>
        <Toggle value={enabled} onValueChange={onToggle} hasGoal={hasGoal} />
      </View>

      {enabled && children && (
        <View style={styles.metricBody}>{children}</View>
      )}

      {!isLast && <View style={styles.metricDivider} />}
    </View>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
const STEP_OPTIONS = [5000, 8000, 10000];
const SLEEP_OPTIONS = [6, 7, 8, 9];
const WATER_GLASSES = ['6', '8', '10'];
const WATER_LITRES = ['1.5', '2', '2.5', '3'];

export default function MetricSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { inviteExpired } = useLocalSearchParams<{ inviteExpired: string }>();

  const [stepsOn, setStepsOn] = useState(false);
  const [stepsGoal, setStepsGoal] = useState<number | null>(null);
  const [stepsCustom, setStepsCustom] = useState('');
  const [stepsAffectsStreak, setStepsAffectsStreak] = useState(false);

  const [sleepOn, setSleepOn] = useState(false);
  const [sleepGoal, setSleepGoal] = useState<number | null>(null);
  const [sleepCustom, setSleepCustom] = useState('');

  const [waterOn, setWaterOn] = useState(false);
  const [waterUnit, setWaterUnit] = useState<'glasses' | 'litres'>('glasses');
  const [waterGoal, setWaterGoal] = useState<string | null>(null);
  const [waterCustom, setWaterCustom] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const stepsLabel = stepsGoal
    ? `${stepsGoal.toLocaleString()} steps / day`
    : stepsCustom ? `${parseInt(stepsCustom).toLocaleString()} steps / day` : null;

  const sleepLabel = sleepGoal
    ? `${sleepGoal}h / night`
    : sleepCustom ? `${sleepCustom}h / night` : null;

  const waterLabel = waterGoal
    ? `${waterGoal} ${waterUnit} / day`
    : waterCustom ? `${waterCustom} ${waterUnit} / day` : null;

  const goalsSet = [stepsOn, sleepOn, waterOn].filter(Boolean).length;

  return (
    <View style={styles.root}>
      <ScreenBackground />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.logoRow}>
          <SyncfitMark width={22} height={22} />
          <Text style={styles.brandTitle}>
            <Text style={styles.brandWhite}>SYNC</Text>
            <Text style={styles.brandOrange}>fit</Text>
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
      >
        {inviteExpired === '1' && (
          <View style={styles.expiredBanner}>
            <Text style={styles.expiredText}>⏱ Invite expired. Ask your partner to send a new one.</Text>
          </View>
        )}

        <Text style={styles.heading}>Your goals</Text>
        <Text style={styles.subheading}>Add what else matters to you.</Text>

        {/* Always tracked — single line */}
        <View style={styles.alwaysLine}>
          <View style={styles.alwaysDot} />
          <Text style={styles.alwaysLineText}>
            <Text style={styles.alwaysLineBold}>Gym</Text>
            <Text style={styles.alwaysLineSep}> & </Text>
            <Text style={styles.alwaysLineBold}>Diet</Text>
            <Text style={styles.alwaysLineMuted}> — always tracked</Text>
          </Text>
        </View>

        {/* Optional tracking */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>ADD TO YOUR GOALS</Text>
          {goalsSet > 0 && <Text style={styles.sectionCount}>{goalsSet} of 3 added</Text>}
        </View>
        <MetricRow
            title="Steps"
            hint="Daily step count"
            enabled={stepsOn}
            savedLabel={stepsLabel}
            onToggle={() => { setStepsOn(prev => { if (prev) { setStepsGoal(null); setStepsCustom(''); } return !prev; }); }}
          >
            <ChipRow
              options={STEP_OPTIONS}
              formatter={(v) => `${(v as number).toLocaleString()}`}
              customPlaceholder="Enter steps"
              customKeyboard="number-pad"
              initialValue={stepsGoal}
              initialCustom={stepsCustom}
              onCommit={(v, custom) => { setStepsGoal(v as number | null); setStepsCustom(custom); }}
            />
            {(stepsGoal !== null || stepsCustom.trim() !== '') && (
              <View style={styles.streakRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.streakTitle}>Count towards streak?</Text>
                  <Text style={styles.streakHint}>
                    {stepsAffectsStreak ? 'Missing steps breaks your streak' : "Tracked but won't affect streak"}
                  </Text>
                </View>
                <Toggle value={stepsAffectsStreak} onValueChange={setStepsAffectsStreak} />
              </View>
            )}
          </MetricRow>

          <MetricRow
            title="Sleep"
            hint="Hours per night"
            enabled={sleepOn}
            savedLabel={sleepLabel}
            onToggle={() => { setSleepOn(prev => { if (prev) { setSleepGoal(null); setSleepCustom(''); } return !prev; }); }}
          >
            <ChipRow
              options={SLEEP_OPTIONS}
              formatter={(v) => `${v}h`}
              customPlaceholder="Enter hours"
              customKeyboard="decimal-pad"
              initialValue={sleepGoal}
              initialCustom={sleepCustom}
              onCommit={(v, custom) => { setSleepGoal(v as number | null); setSleepCustom(custom); }}
            />
          </MetricRow>

          <MetricRow
            title="Water"
            hint="Daily hydration"
            enabled={waterOn}
            savedLabel={waterLabel}
            isLast
            onToggle={() => { setWaterOn(prev => { if (prev) { setWaterGoal(null); setWaterCustom(''); } return !prev; }); }}
          >
            <View style={styles.unitRow}>
              {(['glasses', 'litres'] as const).map(u => (
                <Pressable
                  key={u}
                  style={[styles.unitChip, waterUnit === u && styles.unitChipActive]}
                  onPress={() => { setWaterUnit(u); setWaterGoal(null); setWaterCustom(''); }}
                >
                  <Text style={[styles.chipText, waterUnit === u && styles.chipTextActive]}>
                    {u === 'glasses' ? 'Glasses' : 'Litres'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <ChipRow
              options={waterUnit === 'glasses' ? WATER_GLASSES : WATER_LITRES}
              formatter={(v) => waterUnit === 'glasses' ? `${v} gl` : `${v}L`}
              customPlaceholder={waterUnit === 'glasses' ? 'Enter glasses' : 'Enter litres'}
              customKeyboard="decimal-pad"
              initialValue={waterGoal}
              initialCustom={waterCustom}
              onCommit={(v, custom) => { setWaterGoal(v as string | null); setWaterCustom(custom); }}
            />
          </MetricRow>

        {/* Tip */}
        <View style={styles.tipRow}>
          <Text style={styles.tipText}>
            Connect{' '}
            <Text style={styles.tipBold}>Apple Health</Text>,{' '}
            <Text style={styles.tipBold}>Google Fit</Text> or{' '}
            <Text style={styles.tipBold}>Fitbit</Text>
            {' '}in Settings to auto-track steps and sleep.
          </Text>
        </View>

      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}
        <TouchableOpacity
          style={[styles.nextBtn, saving && { opacity: 0.6 }]}
          activeOpacity={0.85}
          disabled={saving}
          onPress={async () => {
            setSaving(true);
            setSaveError('');
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (!user) { await supabase.auth.signOut(); router.replace('/(auth)/log-in'); return; }

              const stepsCanSave = stepsOn && (stepsGoal !== null || stepsCustom.trim() !== '');
              const sleepCanSave = sleepOn && (sleepGoal !== null || sleepCustom.trim() !== '');
              const waterCanSave = waterOn && (waterGoal !== null || waterCustom.trim() !== '');

              const finalSteps = stepsCanSave ? (stepsCustom.trim() ? parseInt(stepsCustom) : stepsGoal!) : null;
              const finalSleep = sleepCanSave ? (sleepCustom.trim() ? parseFloat(sleepCustom) : sleepGoal!) : null;
              const finalWater = waterCanSave ? (waterCustom.trim() ? parseFloat(waterCustom) : parseFloat(waterGoal!)) : null;

              const { error } = await supabase.from('user_goals').upsert({
                user_id: user.id,
                track_steps: stepsCanSave,
                steps_goal: finalSteps,
                steps_affects_streak: stepsCanSave ? stepsAffectsStreak : false,
                track_water: waterCanSave,
                water_goal: finalWater,
                water_unit: waterUnit,
                track_sleep: sleepCanSave,
                sleep_goal: finalSleep,
              }, { onConflict: 'user_id' });

              if (error) { setSaveError('Failed to save. Please try again.'); return; }

              const { data: existingPair } = await supabase
                .from('pairs').select('id')
                .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
                .eq('status', 'active').maybeSingle();

              if (existingPair) { router.replace('/(setup)/how-it-works' as any); return; }

              let preloadedCode = '';
              try {
                const { data: existing } = await supabase.from('invite_codes').select('code')
                  .eq('created_by', user.id).is('used_at', null).eq('is_revoked', false)
                  .gt('expires_at', new Date().toISOString())
                  .order('created_at', { ascending: false }).limit(1).maybeSingle();
                if (existing) {
                  preloadedCode = existing.code;
                } else {
                  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                  let newCode = '';
                  for (let i = 0; i < 8; i++) newCode += chars[Math.floor(Math.random() * chars.length)];
                  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
                  const { error: codeError } = await supabase.from('invite_codes').insert({ code: newCode, created_by: user.id, expires_at: expiresAt });
                  if (!codeError) preloadedCode = newCode;
                }
              } catch {}

              router.replace(`/(setup)/how-it-works?preloadedCode=${preloadedCode}` as any);
            } catch {
              setSaveError('Something went wrong. Please try again.');
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? <Spinner /> : <Text style={styles.nextBtnText}>Next</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#070710' },
  header: { paddingHorizontal: 24, paddingBottom: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.5, fontFamily: Fonts.bold },
  brandWhite: { color: '#fff' },
  brandOrange: { color: '#F97316' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 4 },

  expiredBanner: {
    backgroundColor: '#1a0d00', borderWidth: 1, borderColor: '#7a3a10',
    borderRadius: 10, padding: 12, marginBottom: 16,
  },
  expiredText: { color: '#F97316', fontSize: 13, fontFamily: Fonts.regular, lineHeight: 20 },

  // Hero
  heading: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -1,
    marginBottom: 8,
    fontFamily: Fonts.bold,
  },
  subheading: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 22,
    marginBottom: 16,
    fontFamily: Fonts.regular,
  },
  alwaysLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  alwaysDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F97316',
  },
  alwaysLineText: {
    fontSize: 16,
    fontFamily: Fonts.regular,
  },
  alwaysLineBold: {
    color: '#fff',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  alwaysLineSep: {
    color: '#fff',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  alwaysLineMuted: {
    color: '#4a4d5a',
    fontFamily: Fonts.regular,
  },
  // Section labels
  sectionLabel: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
    marginTop: 4,
  },
  sectionCount: {
    fontSize: 12,
    color: '#F97316',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },

  // Metric rows
  metricOuter: {},
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 16,
  },
  metricLabels: { flex: 1 },
  metricTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4a4d5a',
    fontFamily: Fonts.semiBold,
    marginBottom: 3,
  },
  metricTitleOn: { color: '#fff' },
  metricHint: {
    fontSize: 12,
    color: '#2e3140',
    fontFamily: Fonts.regular,
  },
  metricHintOn: { color: '#4a4d5a' },
  metricHintSaved: { color: '#F97316' },
  metricBody: {
    paddingBottom: 20,
  },
  metricDivider: {
    height: 1,
    backgroundColor: '#13141f',
  },

  // Chips — pill shaped, more tactile
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 6, minHeight: 44 },
  chip: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#252838',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#F9731620', borderColor: '#F97316' },
  chipText: { color: '#6b7280', fontSize: 13, fontWeight: '600', fontFamily: Fonts.semiBold },
  chipTextActive: { color: '#F97316' },

  customPill: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#252838',
    alignItems: 'center',
  },
  customPillActive: { backgroundColor: '#F9731620', borderColor: '#F97316' },
  customPillText: { color: '#6b7280', fontSize: 13, fontWeight: '600', fontFamily: Fonts.semiBold },
  customPillInput: { color: '#F97316', fontSize: 13, fontWeight: '600', fontFamily: Fonts.semiBold, textAlign: 'center' },

  unitRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  unitChip: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#252838',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitChipActive: { backgroundColor: '#F9731618', borderColor: '#F97316' },

  // Streak toggle row
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#13141f',
    gap: 12,
  },
  streakTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    fontFamily: Fonts.semiBold,
    marginBottom: 3,
  },
  streakHint: {
    fontSize: 11,
    color: '#4a4d5a',
    fontFamily: Fonts.regular,
    lineHeight: 16,
  },

  // Toggle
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

  // Tip
  tipRow: {
    marginTop: 20,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#0d0d1a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#13141f',
  },
  tipText: {
    fontSize: 12,
    color: '#3a3d4a',
    lineHeight: 19,
    fontFamily: Fonts.regular,
  },
  tipBold: {
    color: '#5a5d6a',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },

  // Footer
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: '#070710',
    borderTopWidth: 1,
    borderTopColor: '#0d0d1a',
  },
  nextBtn: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', fontFamily: Fonts.bold },
  saveError: { color: '#ef4444', fontSize: 12, textAlign: 'center', marginBottom: 8, fontFamily: Fonts.regular },
});
