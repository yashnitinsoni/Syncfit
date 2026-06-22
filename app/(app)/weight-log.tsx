import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse, Path, Circle, LinearGradient, Rect } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { cache } from '../../lib/cache';
import { Spinner } from '../../components/Spinner';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="wlOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="wlPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.1} rx={width * 0.7} ry={height * 0.2} fill="url(#wlOrange)" />
      <Ellipse cx={width * 0.85} cy={height * 0.2} rx={width * 0.6} ry={height * 0.18} fill="url(#wlPurple)" />
    </Svg>
  );
}

// ─── Line Chart ───────────────────────────────────────────────────────────────

function WeightChart({ entries, unit }: { entries: WeightEntry[]; unit: string }) {
  const width = useWindowDimensions().width - 64; // card padding
  const height = 90;
  const padX = 4;
  const padY = 8;

  if (entries.length < 2) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#4a4d58', fontSize: 13, fontFamily: Fonts.regular }}>
          Log at least 2 entries to see chart
        </Text>
      </View>
    );
  }

  const vals = entries.map(e => e.weight_value);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const range = maxV - minV || 1;

  const toX = (i: number) => padX + (i / (entries.length - 1)) * (width - padX * 2);
  const toY = (v: number) => padY + (1 - (v - minV) / range) * (height - padY * 2);

  // Build smooth line path
  const points = entries.map((e, i) => ({ x: toX(i), y: toY(e.weight_value) }));
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const cp1x = (points[i - 1].x + points[i].x) / 2;
    d += ` C ${cp1x} ${points[i - 1].y}, ${cp1x} ${points[i].y}, ${points[i].x} ${points[i].y}`;
  }

  // Fill path (close below)
  const fillD = d + ` L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const first = entries[0];
  const last = entries[entries.length - 1];
  const firstLabel = `${formatDate(first.logged_date)} · ${first.weight_value} ${unit}`;
  const lastLabel = `${formatDate(last.logged_date)} · ${last.weight_value} ${unit}`;

  return (
    <View>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#F97316" stopOpacity="0.18" />
            <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={fillD} fill="url(#chartFill)" />
        <Path d={d} stroke="#F97316" strokeWidth={2} fill="none" strokeLinecap="round" />
        {/* End dot */}
        <Circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={4}
          fill="#F97316"
        />
      </Svg>
      <View style={styles.chartLabels}>
        <Text style={styles.chartLabel}>{firstLabel}</Text>
        <Text style={styles.chartLabel}>{lastLabel}</Text>
      </View>
    </View>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

type WeightEntry = { id: string; logged_date: string; weight_value: number };

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getDelta(entries: WeightEntry[], index: number): string | null {
  if (index >= entries.length - 1) return null;
  const diff = entries[index].weight_value - entries[index + 1].weight_value;
  if (diff === 0) return null;
  return `${diff > 0 ? '↑' : '↓'} ${Math.abs(diff).toFixed(1)}`;
}

function getDeltaColor(entries: WeightEntry[], index: number): string {
  if (index >= entries.length - 1) return '#8e8e93';
  const diff = entries[index].weight_value - entries[index + 1].weight_value;
  return diff < 0 ? '#22c55e' : '#ef4444';
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function WeightLogScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [userId, setUserId] = useState('');
  const [unit, setUnit] = useState('kg');
  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteMode, setDeleteMode] = useState(false);
  const [tipVisible, setTipVisible] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      // Show cached entries + unit instantly
      const cachedEntries = cache.get<WeightEntry[]>(`weight_logs:${user.id}`);
      if (cachedEntries) setEntries(cachedEntries);
      const cachedUnit = cache.get<string>(`weight_unit:${user.id}`);
      if (cachedUnit) setUnit(cachedUnit);

      const { data: goals } = await supabase
        .from('user_goals')
        .select('weight_unit')
        .eq('user_id', user.id)
        .maybeSingle();
      if (goals?.weight_unit) {
        setUnit(goals.weight_unit);
        cache.set(`weight_unit:${user.id}`, goals.weight_unit);
      }

      fetchEntries(user.id);
    };
    load();
  }, []);

  const fetchEntries = async (uid: string) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data } = await supabase
      .from('weight_logs')
      .select('id, logged_date, weight_value')
      .eq('user_id', uid)
      .gte('logged_date', thirtyDaysAgo.toISOString().split('T')[0])
      .order('logged_date', { ascending: false });
    if (data) {
      setEntries(data);
      cache.set(`weight_logs:${uid}`, data);
    }
  };

  const handleSave = async () => {
    const val = parseFloat(inputValue);
    if (isNaN(val) || val <= 0 || val > 500) {
      Alert.alert('Invalid weight', 'Please enter a valid weight.');
      return;
    }
    setSaving(true);
    const today = new Date().toISOString().split('T')[0];

    // Upsert — one entry per day
    const { error } = await supabase.from('weight_logs').upsert({
      user_id: userId,
      logged_date: today,
      weight_value: val,
    }, { onConflict: 'user_id,logged_date' });

    setSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setInputValue('');
    fetchEntries(userId);
  };

  const handleDelete = (entry: WeightEntry) => {
    Alert.alert('Delete Entry', `Remove ${entry.weight_value} ${unit} on ${formatDate(entry.logged_date)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await supabase.from('weight_logs').delete().eq('id', entry.id);
          const updated = entries.filter(e => e.id !== entry.id);
          setEntries(updated);
          cache.set(`weight_logs:${userId}`, updated);
        },
      },
    ]);
  };

  // Chart uses ascending order
  const chartEntries = [...entries].reverse();
  const latestWeight = entries[0]?.weight_value;
  const monthDelta = entries.length >= 2
    ? (entries[0].weight_value - entries[entries.length - 1].weight_value).toFixed(1)
    : null;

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
        <Text style={styles.headerTitle}>Weight Log</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tip banner */}
        {tipVisible && (
          <View style={styles.tipBanner}>
            <Text style={styles.tipIcon}>💡</Text>
            <Text style={styles.tipText}>Long press your avatar on the dashboard to log weight faster</Text>
            <TouchableOpacity onPress={() => setTipVisible(false)} activeOpacity={0.7}>
              <Text style={styles.tipGotIt}>Got it</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Title row */}
        <View style={styles.titleRow}>
          <Text style={styles.pageSubtitle}>Only you can see this</Text>
          <View style={styles.privateBadge}>
            <Text style={styles.privateBadgeText}>Private</Text>
          </View>
        </View>

        {/* Chart card */}
        <View style={styles.card}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Last 30 days</Text>
            {latestWeight && (
              <Text style={styles.chartCurrent}>{latestWeight} {unit} now</Text>
            )}
          </View>
          <WeightChart entries={chartEntries} unit={unit} />
          {monthDelta !== null && (
            <View style={styles.deltaRow}>
              <View style={[styles.deltaDot, { backgroundColor: parseFloat(monthDelta) <= 0 ? '#22c55e' : '#ef4444' }]} />
              <Text style={[styles.deltaText, { color: parseFloat(monthDelta) <= 0 ? '#22c55e' : '#ef4444' }]}>
                {parseFloat(monthDelta) <= 0 ? 'Down' : 'Up'} {Math.abs(parseFloat(monthDelta))} {unit} this month
              </Text>
            </View>
          )}
        </View>

        {/* Log today */}
        <View style={styles.card}>
          <Text style={styles.logLabel}>LOG TODAY'S WEIGHT</Text>
          <View style={styles.logRow}>
            <View style={styles.logInputWrap}>
              <TextInput
                style={styles.logInput}
                value={inputValue}
                onChangeText={setInputValue}
                placeholder={latestWeight ? `${latestWeight}` : '0.0'}
                placeholderTextColor="#4a4d58"
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
              <Text style={styles.logUnit}>{unit}</Text>
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, (!inputValue || saving) && styles.saveBtnDisabled]}
              onPress={handleSave}
              activeOpacity={0.85}
              disabled={!inputValue || saving}
            >
              {saving ? <Spinner /> : <Text style={styles.saveBtnText}>Save</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* History */}
        {entries.length > 0 && (
          <>
            <View style={styles.historyHeader}>
              <Text style={styles.sectionLabel}>HISTORY</Text>
              <TouchableOpacity onPress={() => setDeleteMode(d => !d)} activeOpacity={0.7}>
                <Text style={[styles.deleteToggle, deleteMode && { color: '#8e8e93' }]}>
                  {deleteMode ? 'Done' : 'Delete'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.card}>
              {entries.map((entry, i) => {
                const delta = getDelta(entries, i);
                const deltaColor = getDeltaColor(entries, i);
                return (
                  <View key={entry.id}>
                    <TouchableOpacity
                      style={styles.historyRow}
                      onPress={deleteMode ? () => handleDelete(entry) : undefined}
                      activeOpacity={deleteMode ? 0.7 : 1}
                    >
                      <Text style={[styles.historyWeight, deleteMode && { color: '#ef4444' }]}>
                        {entry.weight_value} {unit}
                      </Text>
                      <Text style={styles.historyDate}>{formatDate(entry.logged_date)}</Text>
                      {delta && (
                        <Text style={[styles.historyDelta, { color: deltaColor }]}>{delta}</Text>
                      )}
                    </TouchableOpacity>
                    {i < entries.length - 1 && <View style={styles.rowDivider} />}
                  </View>
                );
              })}
            </View>
          </>
        )}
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
    paddingTop: 4,
  },

  // Tip
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a0d00',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#7a3a10',
    padding: 14,
    gap: 10,
    marginBottom: 16,
  },
  tipIcon: { fontSize: 16 },
  tipText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 13,
    fontFamily: Fonts.regular,
    lineHeight: 18,
  },
  tipGotIt: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },

  // Title
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  privateBadge: {
    backgroundColor: '#1e2028',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  privateBadgeText: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },

  // Card
  card: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    padding: 16,
    marginBottom: 16,
  },

  // Chart
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  chartTitle: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  chartCurrent: {
    color: '#F97316',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  chartLabel: {
    color: '#4a4d58',
    fontSize: 11,
    fontFamily: Fonts.regular,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  deltaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  deltaText: {
    fontSize: 13,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },

  // Log
  logLabel: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    fontFamily: Fonts.semiBold,
    marginBottom: 12,
  },
  logRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  logInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e2028',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  logInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontFamily: Fonts.regular,
  },
  logUnit: {
    color: '#8e8e93',
    fontSize: 14,
    fontFamily: Fonts.regular,
    marginLeft: 4,
  },
  saveBtn: {
    backgroundColor: '#F97316',
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: '#2a1800',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },

  // History
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginHorizontal: 4,
  },
  sectionLabel: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    fontFamily: Fonts.semiBold,
  },
  deleteToggle: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  historyWeight: {
    color: '#F97316',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    width: 90,
  },
  historyDate: {
    flex: 1,
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  historyDelta: {
    fontSize: 13,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#1e2028',
  },
});
