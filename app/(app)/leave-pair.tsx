import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';
import { cache } from '../../lib/cache';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="lpRed" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ef4444" stopOpacity="0.08" />
          <Stop offset="0.5" stopColor="#ef4444" stopOpacity="0.03" />
          <Stop offset="1" stopColor="#ef4444" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.5} cy={height * 0.45} rx={width * 0.8} ry={height * 0.35} fill="url(#lpRed)" />
    </Svg>
  );
}

export default function LeavePairScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [partnerName, setPartnerName] = useState('Friend');
  const [pairId, setPairId] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Use cached settings data — already has pair + partner
      const cached = cache.get<any>(`settings:${user.id}`);
      if (cached?.pair && cached?.partnerData) {
        setPairId(cached.pair.id);
        if (cached.partnerData.name) setPartnerName(cached.partnerData.name.split(' ')[0]);
        return; // no DB fetch needed
      }

      const { data: pair } = await supabase
        .from('pairs')
        .select('id, user1_id, user2_id')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .maybeSingle();

      if (!pair) return;
      setPairId(pair.id);

      const partnerId = pair.user1_id === user.id ? pair.user2_id : pair.user1_id;
      const { data: partnerData } = await supabase
        .from('users')
        .select('name')
        .eq('id', partnerId)
        .maybeSingle();

      if (partnerData?.name) setPartnerName(partnerData.name.split(' ')[0]);
    };
    load();
  }, []);

  const handleLeave = async () => {
    if (!pairId || loading) return;
    setLoading(true);
    await supabase.from('pairs').update({ status: 'inactive' }).eq('id', pairId);
    setLoading(false);
    router.replace('/(setup)/generate-invite' as any);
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

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Leave Pair?</Text>
        <Text style={styles.body}>
          You and {partnerName} will lose access to your shared dashboard, streak history, and calendar. Your data is preserved but hidden.
        </Text>
        <Text style={styles.warning}>This cannot be undone.</Text>

        {/* Buttons */}
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.leaveBtn}
            onPress={handleLeave}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading
              ? <Spinner color="#ef4444" />
              : <Text style={styles.leaveBtnText}>Yes, leave pair</Text>
            }
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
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
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 40,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
    marginBottom: 16,
    textAlign: 'center',
  },
  body: {
    color: '#8e8e93',
    fontSize: 15,
    fontFamily: Fonts.regular,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 16,
  },
  warning: {
    color: '#8e8e93',
    fontSize: 13,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  leaveBtn: {
    backgroundColor: '#2d0a0a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7f1d1d',
  },
  leaveBtnText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
  cancelBtn: {
    backgroundColor: '#13141a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e2028',
  },
  cancelBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
});
