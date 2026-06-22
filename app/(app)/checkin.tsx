import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
  Alert,
  Modal,
  FlatList,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useRef } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Fonts } from '../../constants/fonts';
import NativeSlider from '@react-native-community/slider';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground({ activeTab }: { activeTab: string }) {
  const { width, height } = useWindowDimensions();
  const colors: Record<string, string> = {
    Gym:   '#F97316',
    Diet:  '#22c55e',
    Steps: '#F97316',
    Water: '#38bdf8',
    Sleep: '#6366F1',
  };
  const color = colors[activeTab] ?? '#F97316';
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="bg1" cx="50%" cy="0%" r="60%">
          <Stop offset="0" stopColor={color} stopOpacity="0.18" />
          <Stop offset="0.5" stopColor={color} stopOpacity="0.06" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="bg2" cx="100%" cy="80%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity="0.08" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.5} cy={0} rx={width * 0.9} ry={height * 0.45} fill="url(#bg1)" />
      <Ellipse cx={width} cy={height * 0.8} rx={width * 0.6} ry={height * 0.3} fill="url(#bg2)" />
    </Svg>
  );
}

// ─── Tab Bar ─────────────────────────────────────────────────────────────────

const TABS = [
  { key: 'Gym',   icon: 'barbell-outline' },
  { key: 'Diet',  icon: 'restaurant-outline' },
  { key: 'Steps', icon: 'footsteps-outline' },
  { key: 'Water', icon: 'water-outline' },
  { key: 'Sleep', icon: 'moon-outline' },
];

const TAB_COLORS: Record<string, string> = {
  Gym:   '#F97316',
  Diet:  '#22c55e',
  Steps: '#F97316',
  Water: '#38bdf8',
  Sleep: '#6366F1',
};

const DIET_RATING_COLORS: Record<string, string> = {
  clean: '#22c55e',
  okay:  '#eab308',
  cheat: '#ef4444',
};

function TabBar({ active, onSelect, dietRating }: { active: string; onSelect: (t: string) => void; dietRating?: string }) {
  const { width } = useWindowDimensions();
  const tabW = Math.floor((width - 40 - 4 * 8) / 5);

  return (
    <View style={styles.tabRow}>
      {TABS.map(t => {
        const isActive = t.key === active;
        const baseColor = TAB_COLORS[t.key];
        const color = t.key === 'Diet' && dietRating ? DIET_RATING_COLORS[dietRating] : baseColor;
        return (
          <TouchableOpacity
            key={t.key}
            style={[
              styles.tab,
              { width: tabW },
              isActive && { backgroundColor: color + '22', borderColor: color },
              !isActive && t.key === 'Diet' && dietRating && { borderColor: DIET_RATING_COLORS[dietRating], backgroundColor: DIET_RATING_COLORS[dietRating] + '18' },
            ]}
            onPress={() => onSelect(t.key)}
            activeOpacity={0.7}
          >
            <Ionicons name={t.icon as any} size={15} color={isActive ? color : t.key === 'Diet' && dietRating ? DIET_RATING_COLORS[dietRating] : '#555'} />
            <Text style={[styles.tabLabel, { color: t.key === 'Diet' && dietRating ? DIET_RATING_COLORS[dietRating] : isActive ? color : '#555' }]}>{t.key}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Save Button ─────────────────────────────────────────────────────────────

function SaveBtn({ label, color, onPress, saving }: { label: string; color: string; onPress: () => void; saving: boolean }) {
  return (
    <TouchableOpacity style={[styles.saveBtn, { backgroundColor: color }]} onPress={onPress} activeOpacity={0.85} disabled={saving}>
      <Text style={styles.saveBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Section Label ───────────────────────────────────────────────────────────

function SectionLabel({ text, style }: { text: string; style?: object }) {
  return <Text style={[styles.sectionLabel, style]}>{text}</Text>;
}

// ─── GYM TAB ─────────────────────────────────────────────────────────────────

function GymPhotoBox() {
  const { height } = useWindowDimensions();
  // Scale photo box: 160 on 844px (iPhone 14 Pro), smaller on shorter screens
  const photoBoxHeight = Math.round(160 * (height / 844));
  return (
    <View>
      <SectionLabel text="PHOTOS" style={{ marginTop: 0, marginBottom: 4 }} />
      <TouchableOpacity activeOpacity={0.8} style={[styles.photoBox, { height: photoBoxHeight }]} onPress={() => Alert.alert('Coming soon', 'Photo upload coming in next update!')}>
        <View style={styles.photoBoxInner}>
          <View style={styles.photoIconCircle}>
            <Ionicons name="camera-outline" size={24} color="#F97316" />
          </View>
          <Text style={styles.photoBoxTitle}>Add gym photo</Text>
          <Text style={styles.photoBoxSub}>Stored privately · only you and your person can see</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

function GymTab({ onSaved, scrollRef }: { onSaved: () => void; scrollRef?: React.RefObject<ScrollView | null> }) {
  const [workoutType, setWorkoutType] = useState('');
  const [duration, setDuration] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [types] = useState<string[]>(['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body', 'Cardio', 'Other']);

  const handleSave = () => {
    if (!workoutType) { Alert.alert('Select workout type', 'Please select a workout type.'); return; }
    setSaving(true);
    setTimeout(() => { setSaving(false); onSaved(); }, 300);
  };

  return (
    <View>
      <GymPhotoBox />
      <SectionLabel text="WORKOUT TYPE" />
      <View style={styles.chipsWrap}>
        {types.map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, workoutType === t && { backgroundColor: '#F9731622', borderColor: '#F97316' }]}
            onPress={() => setWorkoutType(prev => prev === t ? '' : t)}
            activeOpacity={0.7}
          >
            <Text style={[styles.chipText, workoutType === t && { color: '#F97316' }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <SectionLabel text="DURATION (OPTIONAL)" />
      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, { width: 75 }]}
          value={duration}
          onChangeText={setDuration}
          keyboardType="number-pad"
          placeholder="45"
          placeholderTextColor="#3a3a45"
          onFocus={() => setTimeout(() => scrollRef?.current?.scrollToEnd({ animated: true }), 10)}
        />
        <Text style={styles.inputUnit}>minutes</Text>
      </View>
      <SectionLabel text="NOTE (OPTIONAL)" />
      <TextInput
        style={[styles.input, styles.textArea]}
        value={note}
        onChangeText={setNote}
        placeholder="How was the session? Any PRs?"
        placeholderTextColor="#3a3a45"
        multiline
        numberOfLines={3}
        onFocus={() => setTimeout(() => scrollRef?.current?.scrollToEnd({ animated: true }), 10)}
      />
      <SaveBtn label="Save Gym Log" color="#F97316" onPress={handleSave} saving={saving} />
    </View>
  );
}

// ─── DIET TAB ────────────────────────────────────────────────────────────────

const DIET_OPTIONS = [
  { key: 'clean', label: 'Clean', sub: 'On track', icon: '✓', color: '#22c55e' },
  { key: 'okay',  label: 'Okay',  sub: 'Not bad',  icon: '!', color: '#eab308' },
  { key: 'cheat', label: 'Cheat', sub: 'Off plan', icon: '✕', color: '#ef4444' },
];

function DietTab({ onSaved, onRatingChange }: { onSaved: () => void; onRatingChange?: (r: string) => void }) {
  const [rating, setRating] = useState('');
  const [hitProtein, setHitProtein] = useState(false);
  const [foodNote, setFoodNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    if (!rating) { Alert.alert('How did you eat?', 'Please select Clean, Okay or Cheat.'); return; }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      onRatingChange?.(rating);
      onSaved();
    }, 300);
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 100 }}>
      <SectionLabel text="HOW DID YOU EAT TODAY?" />
      <View style={styles.dietRow}>
        {DIET_OPTIONS.map(o => {
          const isActive = rating === o.key;
          return (
            <TouchableOpacity
              key={o.key}
              style={[styles.dietCard, isActive && { borderColor: o.color, backgroundColor: `${o.color}18` }]}
              onPress={() => setRating(prev => prev === o.key ? '' : o.key)}
              activeOpacity={0.7}
            >
              <View style={[styles.dietIcon, isActive && { borderColor: o.color }]}>
                <Text style={[styles.dietIconText, isActive && { color: o.color }]}>{o.icon}</Text>
              </View>
              <Text style={[styles.dietLabel, isActive && { color: o.color }]}>{o.label}</Text>
              <Text style={styles.dietSub}>{o.sub}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.toggleRow}
        onPress={() => setHitProtein(v => !v)}
        activeOpacity={0.8}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleRowLabel}>Hit protein goal?</Text>
          <Text style={styles.toggleRowSub}>Did you reach your target today?</Text>
        </View>
        <View style={[styles.toggleTrack, hitProtein && { backgroundColor: '#22c55e' }]}>
          <View style={[styles.toggleThumb, hitProtein && { transform: [{ translateX: 22 }] }]} />
        </View>
      </TouchableOpacity>

      <SectionLabel text="WHAT DID YOU EAT? (OPTIONAL)" />
      <TextInput
        style={[styles.input, styles.textArea]}
        value={foodNote}
        onChangeText={setFoodNote}
        placeholder="Oats, chicken, pizza at dinner..."
        placeholderTextColor="#3a3a45"
        multiline
        numberOfLines={3}
      />

      <SaveBtn label="Save Diet Log" color={DIET_OPTIONS.find(o => o.key === rating)?.color ?? '#22c55e'} onPress={handleSave} saving={saving} />
    </ScrollView>
  );
}

// ─── STEPS TAB ───────────────────────────────────────────────────────────────

const QUICK_STEPS = [5000, 7500, 8500, 10000];

function StepsTab({ onSaved }: { onSaved: () => void }) {
  const [steps, setSteps] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const goal = 10000;
  const count = parseInt(steps) || 0;
  const progress = Math.min(count / goal, 1);

  const handleSave = () => {
    if (!count) { Alert.alert('Enter steps', 'Please enter your step count.'); return; }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 800);
    }, 300);
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Big display */}
      <View style={[styles.stepsCard, saved && { borderColor: '#F9731640' }]}>
        <Text style={styles.stepsCardLabel}>STEPS TODAY</Text>
        <Text style={styles.stepsCount}>{count > 0 ? count.toLocaleString() : '0'}</Text>
        <Text style={styles.stepsUnit}>steps</Text>
        <View style={{ flexDirection: 'row', gap: 4, width: '100%', marginBottom: 8 }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 4, backgroundColor: count >= (i + 1) * 1000 ? '#F97316BF' : '#1e2028' }} />
          ))}
        </View>
        <Text style={styles.progressLabel}>{count.toLocaleString()} of {goal.toLocaleString()} steps</Text>
      </View>

      <SectionLabel text="QUICK SELECT" />
      <View style={styles.chipsWrap}>
        {QUICK_STEPS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, steps === String(s) && { backgroundColor: '#F9731622', borderColor: '#F97316' }]}
            onPress={() => setSteps(String(s))}
            activeOpacity={0.7}
          >
            <Text style={[styles.chipText, steps === String(s) && { color: '#F97316' }]}>{s.toLocaleString()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionLabel text="ENTER EXACT COUNT" style={{ marginTop: 16 }} />
      <TextInput
        style={styles.input}
        value={steps}
        onChangeText={setSteps}
        keyboardType="number-pad"
        placeholder="e.g. 9,240"
        placeholderTextColor="#3a3a45"
      />

      {saved
        ? <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#1e2028', borderWidth: 1, borderColor: '#F9731680' }]} activeOpacity={0.85}>
            <Text style={[styles.saveBtnText, { color: '#F97316' }]}>Saved</Text>
          </TouchableOpacity>
        : <SaveBtn label="Save Steps" color="#F97316" onPress={handleSave} saving={saving} />
      }
    </ScrollView>
  );
}

// ─── WATER TAB ───────────────────────────────────────────────────────────────

function WaterTab({ onSaved }: { onSaved: () => void }) {
  const [glasses, setGlasses] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const goal = 8;

  const handleSave = () => {
    if (!glasses) { Alert.alert('Log water', 'Tap the glasses to log your intake.'); return; }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 800);
    }, 300);
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={styles.waterCountWrap}>
        <Text style={styles.waterCountLabel}>WATER TODAY</Text>
        <Text style={[styles.waterCount, { color: '#38bdf8' }]}>{glasses}</Text>
        <Text style={styles.stepsUnit}>glasses</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(glasses / goal, 1) * 100}%`, backgroundColor: '#38bdf8' }]} />
        </View>
        <Text style={styles.progressLabel}>{glasses} of {goal} glasses</Text>
      </View>

      <SectionLabel text="TAP GLASSES TO LOG" />
      <View style={styles.glassesGrid}>
        {Array.from({ length: goal }).map((_, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.glassBtn, i < glasses && { borderColor: '#38bdf8', backgroundColor: '#38bdf822' }]}
            onPress={() => setGlasses(i < glasses ? i : i + 1)}
            activeOpacity={0.7}
          >
            <Text style={[styles.glassEmoji, { opacity: i < glasses ? 1 : 0.3 }]}>💧</Text>
          </TouchableOpacity>
        ))}
      </View>

      {saved
        ? <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#1e2028', borderWidth: 1, borderColor: '#38bdf880' }]} activeOpacity={0.85}>
            <Text style={[styles.saveBtnText, { color: '#38bdf8' }]}>Saved</Text>
          </TouchableOpacity>
        : <SaveBtn label="Save Water" color="#38bdf8" onPress={handleSave} saving={saving} />
      }
    </ScrollView>
  );
}

// ─── SLEEP TAB ───────────────────────────────────────────────────────────────

function SleepSlider({ value, onChange, onDragStart, onDragEnd }: { value: number; onChange: (v: number) => void; onDragStart?: () => void; onDragEnd?: () => void }) {
  return (
    <View style={{ marginTop: 16, marginBottom: 4 }}>
      <Text style={{ color: '#555', fontSize: 11, fontFamily: Fonts.medium, letterSpacing: 0.8, marginBottom: 4 }}>OR USE THE SLIDER</Text>
      <NativeSlider
        value={value}
        minimumValue={0}
        maximumValue={12}
        step={0.5}
        minimumTrackTintColor="#6366F1"
        maximumTrackTintColor="#1e2028"
        thumbTintColor="#6366F1"
        onValueChange={onChange}
        onSlidingStart={onDragStart}
        onSlidingComplete={onDragEnd}
        style={{ width: '100%', height: 40 }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
        <Text style={{ color: '#555', fontSize: 10, fontFamily: Fonts.regular }}>Too little (&lt;6h)</Text>
        <Text style={{ color: '#6366F1', fontSize: 14, fontFamily: Fonts.semiBold }}>{formatSleep(value)}</Text>
        <Text style={{ color: '#555', fontSize: 10, fontFamily: Fonts.regular }}>Too much (&gt;9h)</Text>
      </View>
    </View>
  );
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const AMPM = ['AM', 'PM'];
const ITEM_H = 40;

function TimeColumn({ items, selected, onSelect }: { items: string[]; selected: string; onSelect: (v: string) => void }) {
  const ref = useRef<FlatList>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const idx = items.indexOf(selected);
    if (idx >= 0) {
      setTimeout(() => ref.current?.scrollToIndex({ index: idx, animated: false }), 50);
    }
  }, []);

  return (
    <Animated.FlatList
      ref={ref}
      data={items}
      keyExtractor={i => i}
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      getItemLayout={(_, index) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
      contentContainerStyle={{ paddingVertical: ITEM_H }}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      scrollEventThrottle={16}
      onMomentumScrollEnd={e => {
        const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
        if (items[idx]) onSelect(items[idx]);
      }}
      renderItem={({ item, index }) => {
        const inputRange = [(index - 2) * ITEM_H, (index - 1) * ITEM_H, index * ITEM_H, (index + 1) * ITEM_H, (index + 2) * ITEM_H];
        const opacity = scrollY.interpolate({ inputRange, outputRange: [0.15, 0.35, 1, 0.35, 0.15], extrapolate: 'clamp' });
        const scale = scrollY.interpolate({ inputRange, outputRange: [0.75, 0.88, 1.08, 0.88, 0.75], extrapolate: 'clamp' });

        return (
          <TouchableOpacity
            style={{ height: ITEM_H, justifyContent: 'center', alignItems: 'center' }}
            onPress={() => {
              onSelect(item);
              ref.current?.scrollToIndex({ index: items.indexOf(item), animated: true });
            }}
            activeOpacity={0.7}
          >
            <Animated.Text style={{
              fontSize: 17,
              fontFamily: Fonts.semiBold,
              color: item === selected ? '#6366F1' : '#888',
              opacity,
              transform: [{ scale }],
            }}>{item}</Animated.Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

function TimePicker({ visible, value, onConfirm, onClose }: {
  visible: boolean;
  value: string;
  onConfirm: (t: string) => void;
  onClose: () => void;
}) {
  const parts = value.match(/(\d+):(\d+)\s*(AM|PM)/);
  const [hour, setHour] = useState(parts?.[1] ?? '11');
  const [minute, setMinute] = useState(parts?.[2] ?? '00');
  const [ampm, setAmpm] = useState<string>(parts?.[3] ?? 'PM');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} activeOpacity={1} onPress={onClose} />
      <View style={{ backgroundColor: '#13141a', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 44, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 16, fontFamily: Fonts.semiBold, marginBottom: 12, textAlign: 'center' }}>Select Time</Text>
        <View style={{ height: ITEM_H * 3, width: 260, flexDirection: 'row', alignItems: 'center' }}>
          {/* highlight bar */}
          <View pointerEvents="none" style={{
            position: 'absolute', left: 0, right: 0,
            top: ITEM_H, height: ITEM_H,
            backgroundColor: '#6366F118', borderRadius: 12,
            borderWidth: 1, borderColor: '#6366F135',
          }} />
          <TimeColumn items={HOURS} selected={hour} onSelect={setHour} />
          <Text style={{ color: '#444', fontSize: 22, fontFamily: Fonts.bold, marginBottom: 2 }}>:</Text>
          <TimeColumn items={MINUTES} selected={minute} onSelect={setMinute} />
          <View style={{ width: 16 }} />
          <TimeColumn items={AMPM} selected={ampm} onSelect={setAmpm} />
        </View>
        <TouchableOpacity
          style={{ backgroundColor: '#6366F1', borderRadius: 14, paddingVertical: 14, marginTop: 16, width: 260 }}
          onPress={() => { onConfirm(`${hour}:${minute} ${ampm}`); onClose(); }}
          activeOpacity={0.85}
        >
          <Text style={{ color: '#fff', fontSize: 16, fontFamily: Fonts.semiBold, textAlign: 'center' }}>Confirm</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

function timeToMinutes(t: string): number {
  const parts = t.match(/(\d+):(\d+)\s*(AM|PM)/);
  if (!parts) return 0;
  let h = parseInt(parts[1]);
  const m = parseInt(parts[2]);
  const ampm = parts[3];
  if (ampm === 'AM' && h === 12) h = 0;
  if (ampm === 'PM' && h !== 12) h += 12;
  return h * 60 + m;
}

function calcSleepHours(sleep: string, wake: string): number {
  let sleepMin = timeToMinutes(sleep);
  let wakeMin = timeToMinutes(wake);
  if (wakeMin <= sleepMin) wakeMin += 24 * 60;
  return (wakeMin - sleepMin) / 60;
}

function formatSleep(h: number): string {
  const totalMin = Math.round(h * 60);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins === 0 ? `${hrs} h` : `${hrs}h ${mins}m`;
}

function SleepTab({ onSaved }: { onSaved: () => void }) {
  const [sleepTime, setSleepTime] = useState('11:00 PM');
  const [wakeTime, setWakeTime] = useState('07:00 AM');
  const [hours, setHours] = useState(() => calcSleepHours('11:00 PM', '07:00 AM'));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [picker, setPicker] = useState<'sleep' | 'wake' | null>(null);

  const handleSleepConfirm = (t: string) => { setSleepTime(t); setHours(calcSleepHours(t, wakeTime)); };
  const handleWakeConfirm = (t: string) => { setWakeTime(t); setHours(calcSleepHours(sleepTime, t)); };
  const handleSliderChange = (v: number) => setHours(Math.round(v * 2) / 2);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => { setSaving(false); setSaved(true); onSaved(); }, 300);
  };

  return (
    <ScrollView scrollEnabled={scrollEnabled} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
      <TimePicker visible={picker === 'sleep'} value={sleepTime} onConfirm={handleSleepConfirm} onClose={() => setPicker(null)} />
      <TimePicker visible={picker === 'wake'} value={wakeTime} onConfirm={handleWakeConfirm} onClose={() => setPicker(null)} />

      <SectionLabel text="WHEN DID YOU SLEEP?" />
      <View style={styles.sleepTimeRow}>
        <TouchableOpacity style={styles.sleepTimeCard} onPress={() => !saved && setPicker('sleep')} activeOpacity={saved ? 1 : 0.7}>
          <Text style={styles.sleepTimeCardLabel}>Slept at</Text>
          <Text style={[styles.sleepTimeValue, saved && { color: '#555' }]}>{sleepTime}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sleepTimeCard} onPress={() => !saved && setPicker('wake')} activeOpacity={saved ? 1 : 0.7}>
          <Text style={styles.sleepTimeCardLabel}>Woke up at</Text>
          <Text style={[styles.sleepTimeValue, saved && { color: '#555' }]}>{wakeTime}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.sleepTotalCard, saved && { borderColor: '#6366F1', backgroundColor: '#6366F10a' }]}>
        <Text style={styles.sleepTotalLabel}>Total sleep</Text>
        <Text style={[styles.sleepTotalHours, { color: '#6366F1' }]}>{formatSleep(hours)}</Text>
      </View>

      <View style={{ opacity: saved ? 0.4 : 1 }} pointerEvents={saved ? 'none' : 'auto'}>
        <SleepSlider value={hours} onChange={handleSliderChange} onDragStart={() => setScrollEnabled(false)} onDragEnd={() => setScrollEnabled(true)} />
      </View>

      {saved
        ? <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#1e2028', borderWidth: 1, borderColor: '#6366F130' }]} onPress={() => setSaved(false)} activeOpacity={0.7}>
            <Text style={[styles.saveBtnText, { color: '#6366F1' }]}>Saved · Edit</Text>
          </TouchableOpacity>
        : <SaveBtn label="Save Sleep" color="#6366F1" onPress={handleSave} saving={saving} />
      }
    </ScrollView>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function CheckinScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('Gym');
  const [dietSaved, setDietSaved] = useState(false);
  const [dietRating, setDietRating] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const color = TAB_COLORS[activeTab];

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const handleSaved = () => {};

  return (
    <View style={styles.root}>
      <ScreenBackground activeTab={activeTab} />

      {/* Fixed header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>Log Today</Text>
        <Text style={styles.headerDate}>{dateStr}</Text>
      </View>

      {/* Fixed tab bar */}
      <TabBar active={activeTab} onSelect={setActiveTab} dietRating={dietSaved ? dietRating : ''} />

      {/* Scrollable content */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 0 }}
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.content}>
          {activeTab === 'Gym'   && <GymTab   onSaved={handleSaved} scrollRef={scrollRef} />}
          {activeTab === 'Diet'  && <DietTab  onSaved={handleSaved} onRatingChange={(r) => { setDietRating(r); setDietSaved(true); }} />}
          {activeTab === 'Steps' && <StepsTab onSaved={handleSaved} />}
          {activeTab === 'Water' && <WaterTab onSaved={handleSaved} />}
          {activeTab === 'Sleep' && <SleepTab onSaved={handleSaved} />}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
  },
  headerDate: {
    fontSize: 13,
    color: '#555',
    fontFamily: Fonts.regular,
    marginTop: 2,
  },

  // Tab row
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e2028',
    backgroundColor: '#13141a',
    gap: 4,
  },
  tabLabel: {
    fontSize: 10,
    color: '#555',
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },

  // Content
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },

  // Section label
  sectionLabel: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
    letterSpacing: 1,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
    marginTop: 12,
  },

  // Chips
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e2028',
    backgroundColor: '#13141a',
  },
  chipText: {
    color: '#888',
    fontSize: 14,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },

  // Input
  input: {
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#1e2028',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.regular,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputUnit: {
    color: '#555',
    fontSize: 15,
    fontFamily: Fonts.regular,
  },

  // Save button
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },

  // Photo box
  photoBox: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1e2028',
    backgroundColor: '#13141a',
    marginBottom: 4,
    marginTop: 2,
  },
  photoBoxInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F9731618',
    borderWidth: 1,
    borderColor: '#F9731644',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoBoxTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  photoBoxSub: {
    color: '#555',
    fontSize: 12,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    paddingHorizontal: 24,
  },

  // Diet
  dietRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dietCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2028',
    backgroundColor: '#13141a',
    gap: 6,
  },
  dietIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2a2d36',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietIconText: {
    color: '#555',
    fontSize: 16,
    fontWeight: '700',
  },
  dietLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  dietSub: {
    color: '#444',
    fontSize: 11,
    fontFamily: Fonts.regular,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#1e2028',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 20,
    gap: 12,
  },
  toggleRowLabel: {
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },
  toggleRowSub: {
    color: '#555',
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  toggleTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#2a2d36',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
  },

  // Steps
  stepsCard: {
    marginTop: 12,
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#F9731640',
    borderRadius: 16,
    padding: 20,
    position: 'relative',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepsCardLabel: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
    letterSpacing: 1,
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
  },
  stepsCount: {
    fontSize: 52,
    fontWeight: '700',
    color: '#F97316',
    fontFamily: Fonts.bold,
    letterSpacing: -2,
  },
  stepsUnit: {
    fontSize: 13,
    color: '#555',
    fontFamily: Fonts.regular,
    marginBottom: 12,
  },
  progressTrack: {
    width: '100%',
    height: 7,
    backgroundColor: '#1e2028',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressLabel: {
    fontSize: 12,
    color: '#555',
    fontFamily: Fonts.regular,
  },

  // Water
  waterCountWrap: {
    marginTop: 12,
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#38bdf840',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 4,
  },
  waterCountLabel: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
    letterSpacing: 1,
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
  },
  waterCount: {
    fontSize: 52,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -2,
  },
  glassesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  glassBtn: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e2028',
    backgroundColor: '#13141a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassEmoji: {
    fontSize: 24,
  },

  // Sleep
  sleepTimeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sleepTimeCard: {
    flex: 1,
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#1e2028',
    borderRadius: 14,
    padding: 16,
  },
  sleepTimeCardLabel: {
    fontSize: 11,
    color: '#555',
    fontFamily: Fonts.regular,
    marginBottom: 6,
  },
  sleepTimeValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
  },
  sleepTotalCard: {
    backgroundColor: '#13141a',
    borderWidth: 1,
    borderColor: '#6366F140',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    position: 'relative',
    marginTop: 16,
  },
  sleepTotalLabel: {
    fontSize: 12,
    color: '#555',
    fontFamily: Fonts.regular,
    marginBottom: 4,
  },
  sleepTotalHours: {
    fontSize: 40,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -1,
  },
});
