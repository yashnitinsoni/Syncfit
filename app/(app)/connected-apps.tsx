import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, {
  Defs, RadialGradient, Stop, Ellipse,
  G, Path, Circle, Rect, LinearGradient,
} from 'react-native-svg';
import { Fonts } from '../../constants/fonts';

// ─── Background ──────────────────────────────────────────────────────────────

function ScreenBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="caOrange" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F97316" stopOpacity="0.12" />
          <Stop offset="0.5" stopColor="#F97316" stopOpacity="0.04" />
          <Stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width * 0.2} cy={height * 0.12} rx={width * 0.7} ry={height * 0.22} fill="url(#caOrange)" />
    </Svg>
  );
}

// ─── App Logos ────────────────────────────────────────────────────────────────

function AppleHealthLogo() {
  return (
    <Svg width={36} height={36} viewBox="0 0 728 728">
      <Defs>
        <LinearGradient id="ahGrad" x1="1077.18" y1="290.09" x2="1224.16" y2="544.67" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ff6ad2" />
          <Stop offset="0.1" stopColor="#fe65c9" />
          <Stop offset="0.27" stopColor="#fb58b0" />
          <Stop offset="0.48" stopColor="#f74387" />
          <Stop offset="0.72" stopColor="#f1254e" />
          <Stop offset="1" stopColor="#e90006" />
        </LinearGradient>
      </Defs>
      <Rect x={0.5} y={0.5} width={727} height={727} rx={191.55} fill="#fff" />
      <Path
        d="M1289.84,394.86c0-50.1-41.49-90.72-92.68-90.72a93.48,93.48,0,0,0-59.49,21.17,93.51,93.51,0,0,0-59.5-21.17c-51.19,0-92.68,40.62-92.68,90.72a89.1,89.1,0,0,0,18.3,54.14h0l.06.06a91.67,91.67,0,0,0,11.4,12.4l122.42,133.15L1260,461.54A89.64,89.64,0,0,0,1289.84,394.86Z"
        fill="url(#ahGrad)"
        transform="translate(-639 -211)"
      />
    </Svg>
  );
}


function HealthConnectLogo() {
  return (
    <Svg width={36} height={36} viewBox="0 0 192 192">
      <Path
        d="M58 142.39s1.16 1.25 1.76 1.86l3.12 3.13a46.32 46.32 0 0 0 65.5 0l34.09-34.06a46.38 46.38 0 0 0 0-65.53l-3.14-3.13a46.13 46.13 0 0 0-32.76-13.58 46.21 46.21 0 0 0-30.3 11.25l-.2.18-.22-.18a52.62 52.62 0 0 0-30.61-11.14A47.1 47.1 0 0 0 16 80.37c.62 18.74 11.26 31.35 15.81 35.9l23.54 23.55Zm-17.59-34.67C37.66 105 28.63 94.81 28.13 79.91a35 35 0 0 1 36.72-36.63 40.51 40.51 0 0 1 22.27 7.63l.23.17-27.64 27.64a46.25 46.25 0 0 0-13.52 34.37v.43l-.43-.43Zm113.46-2.94-34.05 34a34.28 34.28 0 0 1-48.39 0l-3.13-3.13c-.54-.55-1.06-1.1-1.55-1.68s-1-1.23-1.51-1.85a34.28 34.28 0 0 1 3.06-44.83l34.08-34.07a34 34 0 0 1 24.2-10.08 34.08 34.08 0 0 1 24.19 10.08l3.13 3.13a34.31 34.31 0 0 1-.03 48.43Z"
        fill="#fff"
      />
      <Circle cx={125.89} cy={81.02} r={6} fill="#fff" />
    </Svg>
  );
}

function FitbitLogo() {
  return (
    <Svg width={36} height={36} viewBox="2 0 52 54">
      <Path fill="#00bcd6" fillRule="evenodd" d="M22 3A3 3 0 1 0 22 9 3 3 0 1 0 22 3zM22.004 11.5A2.996 3 0 1 0 22.004 17.5 2.996 3 0 1 0 22.004 11.5zM31.495 20.5A3.495 3.5 0 1 0 31.495 27.5 3.495 3.5 0 1 0 31.495 20.5zM42.007 20.002A3.993 3.999 0 1 0 42.007 28 3.993 3.999 0 1 0 42.007 20.002zM31.505 11A3.495 3.5 0 1 0 31.505 18 3.495 3.5 0 1 0 31.505 11zM31.505 30A3.495 3.5 0 1 0 31.505 37 3.495 3.5 0 1 0 31.505 30zM21.996 30.5A2.996 3 0 1 0 21.996 36.5 2.996 3 0 1 0 21.996 30.5zM21.998 38.964A3.003 3.018 0 1 0 21.998 45 3.003 3.018 0 1 0 21.998 38.964zM22.004 20.964A2.996 3 0 1 0 22.004 26.964 2.996 3 0 1 0 22.004 20.964zM13.5 21.5A2.5 2.5 0 1 0 13.5 26.5 2.5 2.5 0 1 0 13.5 21.5zM13.5 31A2.5 2.5 0 1 0 13.5 36 2.5 2.5 0 1 0 13.5 31zM13.5 12A2.5 2.5 0 1 0 13.5 17 2.5 2.5 0 1 0 13.5 12zM6 22A2 2 0 1 0 6 26 2 2 0 1 0 6 22z" clipRule="evenodd" />
    </Svg>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function AppRow({
  logo,
  name,
  sublabel,
  connected,
  onPress,
  isFirst,
  isLast,
}: {
  logo: React.ReactNode;
  name: string;
  sublabel: string;
  connected: boolean;
  onPress: () => void;
  isFirst?: boolean;
  isLast?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.row, !isLast && styles.rowBorder]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.logoWrap}>{logo}</View>
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{name}</Text>
        <Text style={styles.rowSublabel}>{sublabel}</Text>
      </View>
      <Text style={[styles.connectBtn, connected && styles.connectedBtn]}>
        {connected ? 'Connected' : 'Connect'}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ConnectedAppsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Local state only for now — real integration comes later
  const [appleConnected, setAppleConnected] = React.useState(false);
  const [healthConnectConnected, setHealthConnectConnected] = React.useState(false);
  const [fitbitConnected, setFitbitConnected] = React.useState(false);

  const handleConnect = (name: string, connected: boolean, setFn: (v: boolean) => void) => {
    if (connected) {
      Alert.alert(`Disconnect ${name}`, `Stop syncing data from ${name}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Disconnect', style: 'destructive', onPress: () => setFn(false) },
      ]);
    } else {
      Alert.alert(`Connect ${name}`, `${name} integration coming soon. We'll notify you when it's available.`, [
        { text: 'OK' },
      ]);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenBackground />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Connected Apps</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={styles.card}>
          <AppRow
            logo={<AppleHealthLogo />}
            name="Apple Health"
            sublabel="Sync steps and sleep"
            connected={appleConnected}
            onPress={() => handleConnect('Apple Health', appleConnected, setAppleConnected)}
            isFirst
          />
          <AppRow
            logo={<HealthConnectLogo />}
            name="Health Connect"
            sublabel="Sync steps and sleep"
            connected={healthConnectConnected}
            onPress={() => handleConnect('Health Connect', healthConnectConnected, setHealthConnectConnected)}
          />
          <AppRow
            logo={<FitbitLogo />}
            name="Fitbit"
            sublabel="Sync steps and sleep"
            connected={fitbitConnected}
            onPress={() => handleConnect('Fitbit', fitbitConnected, setFitbitConnected)}
            isLast
          />
        </View>
      </View>
    </View>
  );
}

// Need React for useState
import React from 'react';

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
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  card: {
    backgroundColor: '#13141a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e2028',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1e2028',
  },
  logoWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    overflow: 'hidden',
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    fontFamily: Fonts.medium,
    marginBottom: 2,
  },
  rowSublabel: {
    color: '#8e8e93',
    fontSize: 12,
    fontFamily: Fonts.regular,
  },
  connectBtn: {
    color: '#F97316',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  connectedBtn: {
    color: '#22c55e',
  },
});
