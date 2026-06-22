import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions, Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';

// ─── Mock photo data — dates that have a gym photo logged ────────────────────
// In production this will come from the backend
const PHOTOS_BY_DATE: Record<string, string> = {
  '2026-06-01': 'photo', // has a photo
  '2026-06-03': 'photo',
  '2026-06-08': 'photo',
  '2026-06-11': 'photo',
};

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="pcOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="pcBlue" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.25} cy={height * 0.2} rx={width * 0.75} ry={height * 0.3} fill="url(#pcOrange)" />
      <Ellipse cx={width * 0.75} cy={height * 0.2} rx={width * 0.75} ry={height * 0.3} fill="url(#pcBlue)" />
    </Svg>
  );
}

// ─── Mini Calendar Picker ─────────────────────────────────────────────────────

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function pad(n: number) { return String(n).padStart(2, '0'); }

function CalendarPicker({ selected, onSelect, onClose }: {
  selected: string | null;
  onSelect: (date: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const today = new Date();
  const [year, setYear] = useState(selected ? parseInt(selected.split('-')[0]) : today.getFullYear());
  const [month, setMonth] = useState(selected ? parseInt(selected.split('-')[1]) - 1 : today.getMonth());

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthName = new Date(year, month, 1).toLocaleString('en-US', { month: 'long' });

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  return (
    <View style={[cp.sheet, { paddingBottom: insets.bottom + 16 }]}>
      <View style={cp.handle} />
      <View style={cp.nav}>
        <TouchableOpacity onPress={prevMonth} style={cp.navBtn} activeOpacity={0.7}>
          <Text style={cp.navArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={cp.navTitle}>{monthName} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={cp.navBtn} activeOpacity={0.7}>
          <Text style={cp.navArrow}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={cp.dayRow}>
        {DAYS.map((d, i) => <Text key={i} style={cp.dayLabel}>{d}</Text>)}
      </View>
      {rows.map((row, ri) => (
        <View key={ri} style={cp.row}>
          {row.map((day, ci) => {
            if (!day) return <View key={ci} style={cp.cell} />;
            const dateKey = `${year}-${pad(month + 1)}-${pad(day)}`;
            const isSelected = selected === dateKey;
            const hasPhoto = !!PHOTOS_BY_DATE[dateKey];
            const isFuture = new Date(year, month, day) > today;
            return (
              <TouchableOpacity
                key={ci}
                style={[cp.cell, isSelected && cp.cellSelected, isFuture && { opacity: 0.3 }]}
                activeOpacity={0.7}
                disabled={isFuture}
                onPress={() => { onSelect(dateKey); onClose(); }}
              >
                <Text style={[cp.cellText, isSelected && cp.cellTextSelected]}>{day}</Text>
                {hasPhoto && <View style={[cp.dot, isSelected && { backgroundColor: '#fff' }]} />}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
      <TouchableOpacity style={cp.cancelBtn} onPress={onClose} activeOpacity={0.8}>
        <Text style={cp.cancelBtnText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function PhotoComparisonScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [fromDate, setFromDate] = useState<string | null>('2026-06-01');
  const [toDate, setToDate] = useState<string | null>('2026-06-08');
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);

  const formatDisplay = (d: string | null) => {
    if (!d) return 'Select date';
    const date = new Date(d + 'T00:00:00');
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const formatShort = (d: string | null) => {
    if (!d) return '—';
    const date = new Date(d + 'T00:00:00');
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const fromHasPhoto = fromDate ? !!PHOTOS_BY_DATE[fromDate] : false;
  const toHasPhoto = toDate ? !!PHOTOS_BY_DATE[toDate] : false;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenBackground />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <Text style={styles.backBtn}>← Calendar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Photo Comparison</Text>
        <Text style={styles.subtitle}>Compare gym photos over time</Text>

        {/* Date pickers */}
        <View style={styles.dateRow}>
          <TouchableOpacity style={styles.datePicker} activeOpacity={0.7} onPress={() => setPicking('from')}>
            <Text style={styles.datePickerLabel}>From</Text>
            <Text style={styles.datePickerValue}>{formatDisplay(fromDate)}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.datePicker} activeOpacity={0.7} onPress={() => setPicking('to')}>
            <Text style={styles.datePickerLabel}>To</Text>
            <Text style={styles.datePickerValue}>{formatDisplay(toDate)}</Text>
          </TouchableOpacity>
        </View>

        {/* Photo boxes */}
        <View style={styles.photoRow}>
          {/* From */}
          <View style={styles.photoCol}>
            <TouchableOpacity style={styles.photoBox} activeOpacity={0.7} onPress={() => setPicking('from')}>
              {fromHasPhoto ? (
                <View style={styles.photoMock}>
                  <Text style={styles.photoMockEmoji}>🏋️</Text>
                  <Text style={styles.photoMockText}>Gym photo</Text>
                </View>
              ) : (
                <View style={styles.noPhotoState}>
                  <Text style={styles.noPhotoIcon}>📷</Text>
                  <Text style={styles.noPhotoText}>No photo</Text>
                  <Text style={styles.noPhotoSub}>logged this day</Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.photoDateLabel}>{formatShort(fromDate)}</Text>
          </View>

          {/* To */}
          <View style={styles.photoCol}>
            <TouchableOpacity style={styles.photoBox} activeOpacity={0.7} onPress={() => setPicking('to')}>
              {toHasPhoto ? (
                <View style={styles.photoMock}>
                  <Text style={styles.photoMockEmoji}>💪</Text>
                  <Text style={styles.photoMockText}>Gym photo</Text>
                </View>
              ) : (
                <View style={styles.noPhotoState}>
                  <Text style={styles.noPhotoIcon}>📷</Text>
                  <Text style={styles.noPhotoText}>No photo</Text>
                  <Text style={styles.noPhotoSub}>logged this day</Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.photoDateLabel}>{formatShort(toDate)}</Text>
          </View>
        </View>
      </View>

      {/* Date picker modal */}
      <Modal visible={!!picking} transparent animationType="slide" onRequestClose={() => setPicking(null)}>
        <Pressable style={styles.overlay} onPress={() => setPicking(null)} />
        {picking && (
          <CalendarPicker
            selected={picking === 'from' ? fromDate : toDate}
            onSelect={d => picking === 'from' ? setFromDate(d) : setToDate(d)}
            onClose={() => setPicking(null)}
          />
        )}
      </Modal>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { color: '#F97316', fontSize: 16, fontFamily: Fonts.semiBold, fontWeight: '600' },
  content: { paddingHorizontal: 20, paddingTop: 8 },
  title: { color: '#fff', fontSize: 28, fontFamily: Fonts.bold, fontWeight: '700', letterSpacing: -0.5, marginBottom: 4 },
  subtitle: { color: '#666', fontSize: 14, fontFamily: Fonts.regular, marginBottom: 24 },
  dateRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  datePicker: { flex: 1, backgroundColor: '#13141a', borderRadius: 14, borderWidth: 1, borderColor: '#1e2028', padding: 14 },
  datePickerLabel: { color: '#666', fontSize: 12, fontFamily: Fonts.regular, marginBottom: 4 },
  datePickerValue: { color: '#fff', fontSize: 15, fontFamily: Fonts.semiBold, fontWeight: '600' },
  photoRow: { flexDirection: 'row', gap: 12 },
  photoCol: { flex: 1, alignItems: 'center', gap: 10 },
  photoBox: { width: '100%', aspectRatio: 0.75, backgroundColor: '#13141a', borderRadius: 16, borderWidth: 1, borderColor: '#1e2028', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoMock: { alignItems: 'center', gap: 8 },
  photoMockEmoji: { fontSize: 48 },
  photoMockText: { color: '#666', fontSize: 13, fontFamily: Fonts.regular },
  noPhotoState: { alignItems: 'center', gap: 4 },
  noPhotoIcon: { fontSize: 32, opacity: 0.4, marginBottom: 4 },
  noPhotoText: { color: '#444', fontSize: 14, fontFamily: Fonts.semiBold, fontWeight: '600' },
  noPhotoSub: { color: '#333', fontSize: 12, fontFamily: Fonts.regular },
  photoDateLabel: { color: '#fff', fontSize: 15, fontFamily: Fonts.semiBold, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
});

const cp = StyleSheet.create({
  sheet: { backgroundColor: '#0e0f14', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, borderWidth: 1, borderColor: '#1e2028', borderBottomWidth: 0 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#2a2d36', alignSelf: 'center', marginBottom: 16 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#13141a', borderWidth: 1, borderColor: '#1e2028', alignItems: 'center', justifyContent: 'center' },
  navArrow: { color: '#F97316', fontSize: 22, lineHeight: 26 },
  navTitle: { color: '#fff', fontSize: 17, fontFamily: Fonts.bold, fontWeight: '700' },
  dayRow: { flexDirection: 'row', marginBottom: 4 },
  dayLabel: { flex: 1, textAlign: 'center', color: '#555', fontSize: 12, fontFamily: Fonts.medium },
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 3 },
  cellSelected: { backgroundColor: '#F97316', borderRadius: 10 },
  cellText: { color: '#fff', fontSize: 14, fontFamily: Fonts.medium },
  cellTextSelected: { fontFamily: Fonts.bold, fontWeight: '700' },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#F97316' },
  cancelBtn: { marginTop: 12, backgroundColor: '#13141a', borderRadius: 14, borderWidth: 1, borderColor: '#1e2028', paddingVertical: 14, alignItems: 'center' },
  cancelBtnText: { color: '#888', fontSize: 15, fontFamily: Fonts.semiBold },
});
