import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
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
import { cache } from '../../lib/cache';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="wtOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="wtPurple" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.08" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.12} rx={width * 0.7} ry={height * 0.22} fill="url(#wtOrange)" />
      <Ellipse cx={width * 0.85} cy={height * 0.22} rx={width * 0.6} ry={height * 0.2} fill="url(#wtPurple)" />
    </Svg>
  );
}

type WorkoutType = { id: string; name: string; is_default: boolean };

export default function WorkoutTypesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [userId, setUserId] = useState('');
  const [types, setTypes] = useState<WorkoutType[]>([]);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      console.log('getUser result:', { user: user?.id, email: user?.email, error });
      if (!user) {
        console.log('NO USER — not fetching types');
        return;
      }
      setUserId(user.id);
      fetchTypes(user.id);
    };
    load();
  }, []);

  const DEFAULT_TYPES = ['Push', 'Pull', 'Legs', 'Full Body', 'Lower Body'];

  const fetchTypes = async (uid: string) => {
    // Show cached instantly
    const cached = cache.get<WorkoutType[]>(`workout_types:${uid}`);
    if (cached) setTypes(cached);

    const { data, error } = await supabase
      .from('workout_types')
      .select('id, name, is_default')
      .eq('user_id', uid)
      .order('created_at', { ascending: true });

    if (data && data.length > 0) {
      cache.set(`workout_types:${uid}`, data);
      setTypes(data);
      return;
    }

    // Nothing returned — seed defaults for this user
    const rows = [
      ...DEFAULT_TYPES.map(name => ({ user_id: uid, name, is_default: false })),
      { user_id: uid, name: 'Other', is_default: true },
    ];
    const { data: inserted } = await supabase
      .from('workout_types')
      .insert(rows)
      .select('id, name, is_default');
    if (inserted) setTypes(inserted);
  };

  const handleAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed || adding) return;
    if (types.some(t => t.name.toLowerCase() === trimmed.toLowerCase())) {
      Alert.alert('Already exists', 'A type with this name already exists.');
      return;
    }
    setAdding(true);
    const { data, error } = await supabase
      .from('workout_types')
      .insert({ user_id: userId, name: trimmed, is_default: false })
      .select('id, name, is_default')
      .single();
    setAdding(false);
    if (error) { Alert.alert('Error', error.message); return; }
    const updated = [...types, data];
    setTypes(updated);
    cache.set(`workout_types:${userId}`, updated);
    setNewName('');
  };

  const handleDelete = (item: WorkoutType) => {
    if (item.is_default) return;
    Alert.alert(
      'Remove Type',
      `Remove "${item.name}" from your workout types?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await supabase.from('workout_types').delete().eq('id', item.id);
            const updated = types.filter(t => t.id !== item.id);
            setTypes(updated);
            cache.set(`workout_types:${userId}`, updated);
          },
        },
      ]
    );
  };

  const customTypes = types.filter(t => !t.is_default);
  const defaultType = types.find(t => t.is_default);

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
        <Text style={styles.headerTitle}>Workout Types</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.subtitle}>These appear in your gym check-in. "Other" is always kept.</Text>

        {/* Add new */}
        <View style={styles.addCard}>
          <Text style={styles.addCardLabel}>ADD NEW TYPE</Text>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Shoulder Day"
              placeholderTextColor="#4a4d58"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleAdd}
            />
            <TouchableOpacity
              style={[styles.addBtn, (!newName.trim() || adding) && styles.addBtnDisabled]}
              onPress={handleAdd}
              activeOpacity={0.85}
              disabled={!newName.trim() || adding}
            >
              <Text style={[styles.addBtnText, (!newName.trim() || adding) && { color: '#4a4d58' }]}>{adding ? '…' : 'Add'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current types */}
        <Text style={styles.sectionHeader}>CURRENT TYPES</Text>
        <View style={styles.listCard}>
          {customTypes.map((item, index) => (
            <View key={item.id}>
              <View style={styles.typeRow}>
                <TouchableOpacity onPress={() => handleDelete(item)} activeOpacity={0.7} style={styles.deleteBtn}>
                  <View style={styles.minusCircle}>
                    <Text style={styles.minusText}>−</Text>
                  </View>
                </TouchableOpacity>
                <Text style={styles.typeName}>{item.name}</Text>
              </View>
              {(index < customTypes.length - 1 || defaultType) && (
                <View style={styles.rowDivider} />
              )}
            </View>
          ))}

          {/* Other — always last, not deletable */}
          {defaultType && (
            <View style={styles.typeRow}>
              <View style={styles.deleteBtnPlaceholder} />
              <Text style={styles.typeName}>{defaultType.name}</Text>
              <Text style={styles.defaultLabel}>Default</Text>
            </View>
          )}

          {customTypes.length === 0 && !defaultType && (
            <Text style={styles.emptyText}>No types yet. Add one above.</Text>
          )}
        </View>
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
    fontSize: 13,
    fontFamily: Fonts.regular,
    lineHeight: 20,
    marginBottom: 20,
  },

  // Add card
  addCard: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    padding: 16,
    marginBottom: 24,
  },
  addCardLabel: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  addInput: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e2028',
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.regular,
  },
  addBtn: {
    backgroundColor: '#F97316',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: '#1e2028',
  },
  addBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },

  // List
  sectionHeader: {
    color: '#8e8e93',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
    marginLeft: 4,
  },
  listCard: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    overflow: 'hidden',
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#1e2028',
    marginHorizontal: 16,
  },
  deleteBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnPlaceholder: {
    width: 24,
  },
  minusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  typeName: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
    fontFamily: Fonts.medium,
    fontWeight: '500',
  },
  defaultLabel: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  emptyText: {
    color: '#4a4d58',
    fontSize: 14,
    fontFamily: Fonts.regular,
    padding: 16,
    textAlign: 'center',
  },
});
