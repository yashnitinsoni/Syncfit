import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import SyncfitMark from '../../assets/icons/syncfit-mark.svg';
import { Fonts } from '../../constants/fonts';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../../components/Spinner';

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="rsOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.05" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="rsIndigo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#6366F1" stopOpacity="0.10" />
          <Stop offset="0.5" stopColor="#6366F1" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.3} cy={height * 0.4} rx={width * 0.6} ry={height * 0.3} fill="url(#rsOrange)" />
      <Ellipse cx={width * 0.7} cy={height * 0.5} rx={width * 0.6} ry={height * 0.3} fill="url(#rsIndigo)" />
    </Svg>
  );
}

const RELATIONSHIP_OPTIONS = ['Partner', 'Friend', 'Family', 'Other'];

export default function RelationshipSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pairId } = useLocalSearchParams<{ pairId: string }>();
  const [relationship, setRelationship] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    if (!relationship) { setError(true); return; }
    setSaving(true);
    try {
      if (pairId) {
        await supabase
          .from('pairs')
          .update({ relationship_type: relationship })
          .eq('id', pairId);
      }
      router.replace('/(setup)/connected' as any);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      <ScreenBackground />

      <View style={styles.logoRow}>
        <SyncfitMark width={22} height={22} />
        <Text style={styles.brandTitle}>
          <Text style={styles.brandWhite}>SYNC</Text>
          <Text style={styles.brandOrange}>fit</Text>
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.emoji}>🎉</Text>
        <Text style={styles.heading}>You're connected!</Text>
        <Text style={styles.subheading}>One last thing — who did you connect with?</Text>

        <View style={styles.optionsRow}>
          {RELATIONSHIP_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt}
              style={[
                styles.chip,
                relationship === opt && styles.chipActive,
                error && !relationship && styles.chipError,
              ]}
              activeOpacity={0.8}
              onPress={() => { setRelationship(opt); setError(false); }}
            >
              <Text style={[styles.chipText, relationship === opt && styles.chipTextActive]}>
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {error && !relationship && (
          <Text style={styles.errorText}>Please select one to continue</Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, (!relationship || saving) && { opacity: 0.5 }]}
        activeOpacity={0.85}
        onPress={handleContinue}
        disabled={!relationship || saving}
      >
        {saving
          ? <Spinner />
          : <Text style={styles.primaryButtonText}>Continue</Text>
        }
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    paddingHorizontal: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontFamily: Fonts.bold,
  },
  brandWhite: { color: '#fff' },
  brandOrange: { color: '#F97316' },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 10,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  subheading: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    fontFamily: Fonts.regular,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#1B212A',
    borderWidth: 1,
    borderColor: '#242A33',
  },
  chipActive: {
    backgroundColor: 'transparent',
    borderColor: '#F97316',
  },
  chipError: {
    borderColor: '#ef4444',
  },
  chipText: {
    color: '#8e8e93',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
  },
  chipTextActive: {
    color: '#F97316',
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 12,
    fontFamily: Fonts.regular,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Fonts.bold,
  },
});
