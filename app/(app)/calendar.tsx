import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions, Modal, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="calOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.01" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="calBlue" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.01" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.25} cy={height * 0.28} rx={width * 0.75} ry={height * 0.32} fill="url(#calOrange)" />
      <Ellipse cx={width * 0.75} cy={height * 0.28} rx={width * 0.75} ry={height * 0.32} fill="url(#calBlue)" />
    </Svg>
  );
}

// ─── Types ───────────────────────────────────────────────────────────────────

type DayStatus = 'both' | 'one' | 'missed' | 'freeze' | 'rest' | 'future';

const MOCK_DATA: Record<string, DayStatus> = {
  '2026-06-01': 'both',
  '2026-06-02': 'both',
  '2026-06-03': 'both',
  '2026-06-04': 'one',
  '2026-06-05': 'missed',
  '2026-06-06': 'rest',
  '2026-06-07': 'rest',
  '2026-06-08': 'both',
  '2026-06-09': 'both',
  '2026-06-10': 'freeze',
  '2026-06-11': 'both',
  '2026-06-12': 'one',
  '2026-06-13': 'rest',
  '2026-06-14': 'rest',
};

const STATUS_COLOR: Record<DayStatus, string> = {
  both:   '#22c55e',
  one:    '#eab308',
  missed: '#ef4444',
  freeze: '#38bdf8',
  rest:   'transparent',
  future: 'transparent',
};

const STATUS_LABEL: Record<DayStatus, string> = {
  both:   'Both logged',
  one:    'One logged',
  missed: 'Missed',
  freeze: 'Freeze used',
  rest:   'Rest day',
  future: '',
};

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const REACTIONS = ['❤️', '🔥', '💪', '😂', '🏆'];

// ─── Mock day detail ─────────────────────────────────────────────────────────

const MOCK_DETAIL: Record<string, {
  you: { gym?: string; diet?: string; steps?: string; water?: string; sleep?: string };
  friend: { gym?: string; diet?: string; steps?: string; water?: string; sleep?: string };
}> = {
  '2026-06-01': {
    you:    { gym: 'Push · 55min', diet: 'Clean', steps: '8,300', water: '6', sleep: '7h 30m' },
    friend: { gym: 'Pull · 50min', diet: 'Clean', steps: '9,100', water: '7', sleep: '8h' },
  },
  '2026-06-02': {
    you:    { gym: 'Pull · 60min', diet: 'Clean', steps: '9,400', water: '7', sleep: '8h' },
    friend: { gym: 'Upper · 45min', diet: 'Clean', steps: '11,000', water: '8', sleep: '7h 30m' },
  },
  '2026-06-03': {
    you:    { gym: 'Legs · 70min', diet: 'Clean', steps: '6,200', water: '8', sleep: '7h' },
    friend: { gym: 'Legs · 60min', diet: 'Okay', steps: '7,800', water: '6', sleep: '6h 30m' },
  },
  '2026-06-04': {
    you:    { gym: 'Cardio · 40min', diet: 'Okay', steps: '11,500', water: '5', sleep: '6h' },
    friend: undefined as any,
  },
  '2026-06-05': {
    you:    undefined as any,
    friend: undefined as any,
  },
  '2026-06-08': {
    you:    { gym: 'Full Body · 65min', diet: 'Clean', steps: '7,700', water: '7', sleep: '8h 30m' },
    friend: { gym: 'Push · 55min', diet: 'Clean', steps: '8,400', water: '8', sleep: '8h' },
  },
  '2026-06-09': {
    you:    { gym: 'Upper · 50min', diet: 'Clean', steps: '10,200', water: '6', sleep: '7h' },
    friend: { gym: 'Pull · 60min', diet: 'Cheat', steps: '5,300', water: '5', sleep: '7h 30m' },
  },
  '2026-06-10': {
    you:    { steps: '4,100', water: '4', sleep: '6h' },
    friend: { gym: 'Legs · 55min', diet: 'Clean', steps: '9,200', water: '7', sleep: '8h' },
  },
  '2026-06-11': {
    you:    { gym: 'Push · 60min', diet: 'Clean', steps: '8,800', water: '7', sleep: '7h 30m' },
    friend: { gym: 'Cardio · 45min', diet: 'Clean', steps: '12,300', water: '9', sleep: '8h' },
  },
  '2026-06-12': {
    you:    { gym: 'Pull · 55min', diet: 'Okay', steps: '7,200', water: '6', sleep: '7h' },
    friend: undefined as any,
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}
function pad(n: number) { return String(n).padStart(2, '0'); }

// ─── Day Detail Sheet ────────────────────────────────────────────────────────

function DaySheet({ dateKey, status, onClose }: { dateKey: string; status: DayStatus; onClose: () => void }) {
  const [reaction, setReaction] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const date = new Date(dateKey + 'T00:00:00');
  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const dateLabel = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const rawDetail = MOCK_DETAIL[dateKey];
  const detail = rawDetail ? {
    you: rawDetail.you ?? null,
    friend: rawDetail.friend ?? null,
  } : null;
  const statusColor = STATUS_COLOR[status];
  const statusLabel = STATUS_LABEL[status];

  const StatRow = ({ label, value, color }: { label: string; value?: string; color?: string }) => (
    <View style={sh.statRow}>
      <Text style={sh.statLabel}>{label}</Text>
      <Text style={[sh.statValue, color ? { color } : {}]}>{value || '—'}</Text>
    </View>
  );

  const dietColor = (v?: string) => v === 'Clean' ? '#22c55e' : v === 'Okay' ? '#eab308' : v === 'Cheat' ? '#ef4444' : undefined;

  return (
    <View style={sh.sheet}>
      {/* Handle */}
      <View style={sh.handle} />

      {/* Date header */}
      <View style={sh.dateHeader}>
        <View>
          <Text style={sh.dayName}>{dayName}</Text>
          <Text style={sh.dateLabel}>{dateLabel}</Text>
        </View>
        {statusLabel ? (
          <View style={sh.statusBadge}>
            <View style={[sh.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[sh.statusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        ) : null}
      </View>

      {/* Photo boxes */}
      <View style={sh.photoRow}>
        <View style={[sh.photoBox, { borderColor: '#F97316' }]}>
          <Text style={sh.photoEmoji}>🏋️</Text>
          <Text style={[sh.photoLabel, { color: '#F97316' }]}>YOU</Text>
        </View>
        <View style={{ flex: 1, position: 'relative' }}>
          <View style={[sh.photoBox, { borderColor: '#6366F1', flex: 1 }]}>
            <Text style={sh.photoEmoji}>💪</Text>
            <Text style={[sh.photoLabel, { color: '#6366F1' }]}>FRIEND</Text>
          </View>
          {reaction && (
            <View style={sh.reactionBadge}>
              <Text style={sh.reactionBadgeEmoji}>{reaction}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Stats */}
      <View style={sh.statsRow}>
        {/* You */}
        <View style={sh.statsCol}>
          <Text style={[sh.statsName, { color: '#F97316' }]}>YOU</Text>
          {detail?.you ? (
            <>
              <StatRow label="Gym" value={detail.you.gym} color={detail.you.gym ? '#F97316' : undefined} />
              <StatRow label="Diet" value={detail.you.diet} color={dietColor(detail.you.diet)} />
              <StatRow label="Steps" value={detail.you.steps} color={detail.you.steps ? '#F97316' : undefined} />
              <StatRow label="Water" value={detail.you.water ? `${detail.you.water} glasses` : undefined} />
              <StatRow label="Sleep" value={detail.you.sleep} color={detail.you.sleep ? '#6366F1' : undefined} />
            </>
          ) : <Text style={sh.noData}>Not logged</Text>}
        </View>
        {/* Friend */}
        <View style={sh.statsCol}>
          <Text style={[sh.statsName, { color: '#6366F1' }]}>FRIEND</Text>
          {detail?.friend ? (
            <>
              <StatRow label="Gym" value={detail.friend.gym} color={detail.friend.gym ? '#6366F1' : undefined} />
              <StatRow label="Diet" value={detail.friend.diet} color={dietColor(detail.friend.diet)} />
              <StatRow label="Steps" value={detail.friend.steps} color={detail.friend.steps ? '#6366F1' : undefined} />
              <StatRow label="Water" value={detail.friend.water ? `${detail.friend.water} glasses` : undefined} />
              <StatRow label="Sleep" value={detail.friend.sleep} color={detail.friend.sleep ? '#6366F1' : undefined} />
            </>
          ) : <Text style={sh.noData}>Not logged</Text>}
        </View>
      </View>

      {/* Reactions */}
      <Text style={sh.reactLabel}>REACT</Text>
      <View style={sh.reactRow}>
        {REACTIONS.map(r => (
          <TouchableOpacity
            key={r}
            style={[sh.reactBtn, reaction === r && sh.reactBtnActive, reaction && reaction !== r && sh.reactBtnDim]}
            activeOpacity={0.7}
            disabled={!!reaction && reaction !== r}
            onPress={() => setReaction(prev => prev === r ? null : r)}
          >
            <Text style={[sh.reactEmoji, reaction && reaction !== r && { opacity: 0.3 }]}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const today = new Date();
  const router = useRouter();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<{ dateKey: string; status: DayStatus } | null>(null);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const monthName = new Date(year, month, 1).toLocaleString('en-US', { month: 'long' });

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  const cells: { day: number | null; dateKey: string | null }[] = [];
  for (let i = 0; i < firstDay; i++) cells.push({ day: null, dateKey: null });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, dateKey: `${year}-${pad(month + 1)}-${pad(d)}` });
  while (cells.length % 7 !== 0) cells.push({ day: null, dateKey: null });
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenBackground />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Calendar</Text>
        <View style={styles.legend}>
          {([['#22c55e', 'Both'], ['#eab308', 'One'], ['#ef4444', 'Missed'], ['#38bdf8', 'Freeze']] as const).map(([color, label]) => (
            <View key={label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: color }]} />
              <Text style={styles.legendLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Month nav */}
      <View style={styles.monthNav}>
        <TouchableOpacity style={styles.navBtn} onPress={prevMonth} activeOpacity={0.7}>
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{monthName} {year}</Text>
        <TouchableOpacity style={styles.navBtn} onPress={nextMonth} activeOpacity={0.7}>
          <Text style={styles.navArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Day labels */}
      <View style={styles.dayRow}>
        {DAYS.map(d => <Text key={d} style={styles.dayLabel}>{d}</Text>)}
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {rows.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((cell, ci) => {
              if (!cell.day || !cell.dateKey) return <View key={ci} style={styles.cell} />;
              const isToday = cell.day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
              const isFuture = new Date(year, month, cell.day) > today;
              const status: DayStatus = isFuture ? 'future' : (MOCK_DATA[cell.dateKey] ?? 'missed');
              const isRest = status === 'rest';
              const showDot = !isRest && !isFuture;
              const dk = cell.dateKey;

              return (
                <TouchableOpacity
                  key={ci}
                  style={[styles.cell, isToday && styles.todayCell]}
                  activeOpacity={0.7}
                  onPress={() => !isFuture && setSelectedDay({ dateKey: dk, status })}
                >
                  <Text style={[styles.dayNum, isFuture && { color: '#333' }, isToday && { color: '#F97316', fontFamily: Fonts.bold }]}>
                    {cell.day}
                  </Text>
                  {isRest && <Text style={styles.restLabel}>REST</Text>}
                  {showDot && <View style={[styles.dot, { backgroundColor: STATUS_COLOR[status] }]} />}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Compare Photos */}
      <TouchableOpacity style={styles.compareBtn} activeOpacity={0.8} onPress={() => router.push('/photo-comparison')}>
        <Text style={styles.compareBtnText}>Compare Photos</Text>
      </TouchableOpacity>

      {/* Day Detail Modal */}
      <Modal visible={!!selectedDay} transparent animationType="slide" onRequestClose={() => setSelectedDay(null)}>
        <Pressable style={styles.overlay} onPress={() => setSelectedDay(null)} />
        {selectedDay && (
          <DaySheet dateKey={selectedDay.dateKey} status={selectedDay.status} onClose={() => setSelectedDay(null)} />
        )}
      </Modal>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  headerTitle: { color: '#fff', fontSize: 26, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: -0.5 },
  legend: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendLabel: { color: '#888', fontSize: 10, fontFamily: Fonts.regular },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 16, marginBottom: 12 },
  navBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#13141a', borderWidth: 1, borderColor: '#1e2028', alignItems: 'center', justifyContent: 'center' },
  navArrow: { color: '#F97316', fontSize: 22, fontFamily: Fonts.semiBold, lineHeight: 26 },
  monthTitle: { color: '#fff', fontSize: 20, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: -0.3 },
  dayRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 12, marginBottom: 4 },
  dayLabel: { flex: 1, textAlign: 'center', color: '#888', fontSize: 11, fontFamily: Fonts.medium, fontWeight: '500', letterSpacing: 0.5 },
  grid: { paddingHorizontal: 20 },
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 3 },
  todayCell: { backgroundColor: '#F9731615', borderRadius: 10, borderWidth: 1, borderColor: '#F97316' },
  dayNum: { color: '#fff', fontSize: 15, fontFamily: Fonts.medium, fontWeight: '500' },
  restLabel: { color: '#333', fontSize: 8, fontFamily: Fonts.medium, letterSpacing: 0.5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  compareBtn: { marginHorizontal: 20, marginTop: 24, backgroundColor: '#0a0a12', borderRadius: 32, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingVertical: 18, alignItems: 'center' },
  compareBtnText: { color: '#fff', fontSize: 16, fontFamily: Fonts.semiBold, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
});

const sh = StyleSheet.create({
  sheet: { backgroundColor: '#0e0f14', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderWidth: 1, borderColor: '#1e2028', borderBottomWidth: 0 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#2a2d36', alignSelf: 'center', marginBottom: 16 },
  dateHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  dayName: { color: '#555', fontSize: 12, fontFamily: Fonts.medium, letterSpacing: 1, marginBottom: 2 },
  dateLabel: { color: '#fff', fontSize: 22, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: -0.5 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: Fonts.semiBold, fontWeight: '600' },
  photoRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  photoBox: { flex: 1, height: 130, borderRadius: 16, backgroundColor: '#0e0f14', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 6 },
  photoEmoji: { fontSize: 44 },
  photoLabel: { fontSize: 11, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  statsCol: { flex: 1, gap: 5, paddingLeft: 8 },
  statsName: { fontSize: 11, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  statRow: { gap: 1 },
  statLabel: { color: '#555', fontSize: 11, fontFamily: Fonts.regular },
  statValue: { color: '#fff', fontSize: 14, fontFamily: Fonts.semiBold, fontWeight: '600' },
  divider: { width: 1, backgroundColor: '#1e2028' },
  noData: { color: '#444', fontSize: 12, fontFamily: Fonts.regular, paddingTop: 4 },
  reactLabel: { color: '#555', fontSize: 11, fontFamily: Fonts.semiBold, letterSpacing: 1, marginBottom: 8, marginTop: 12, paddingLeft: 8 },
  reactRow: { flexDirection: 'row', gap: 8, marginBottom: 0 },
  reactBtn: { flex: 1, aspectRatio: 1, backgroundColor: '#0e0f14', borderRadius: 999, borderWidth: 1, borderColor: '#1e2028', alignItems: 'center', justifyContent: 'center' },
  reactBtnActive: { borderColor: '#F97316', backgroundColor: '#F9731615' },
  reactBtnDim: { borderColor: '#1e2028', backgroundColor: '#0a0a0f' },
  reactEmoji: { fontSize: 24 },
  reactionBadge: { position: 'absolute', top: -24, right: -20, zIndex: 10 },
  reactionBadgeEmoji: { fontSize: 44 },
});
