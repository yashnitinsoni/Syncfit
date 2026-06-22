import {
  View,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { useRef, useEffect, useCallback } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import SyncfitMark from '../assets/icons/syncfit-mark.svg';

const TAB_KEYS = ['home', 'checkin', 'together', 'calendar', 'history'];
const paddingH = 8;

const ROUTES: Record<string, string> = {
  home:     '/(app)/dashboard',
  checkin:  '/(app)/checkin',
  together: '/(app)/together',
  calendar: '/(app)/calendar',
  history:  '/(app)/history',
};

const PATH_TO_TAB: Record<string, string> = {
  '/dashboard': 'home',
  '/checkin':   'checkin',
  '/together':  'together',
  '/calendar':  'calendar',
  '/history':   'history',
};

function TabIcon({ tabKey, active }: { tabKey: string; active: boolean }) {
  const color = active ? '#F97316' : '#fff';
  const size = 26;

  if (tabKey === 'together') {
    return <SyncfitMark width={36} height={36} />;
  }

  const icons: Record<string, React.ReactNode> = {
    home: (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M3 12L12 3L21 12V21H15V15H9V21H3V12Z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      </Svg>
    ),
    checkin: (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    ),
    calendar: (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={1.8} fill="none" />
        <Path d="M3 9H21M8 2V6M16 2V6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M7 13H9M11 13H13M15 13H17M7 17H9M11 17H13" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    ),
    history: (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 8v4l3 3M12 3a9 9 0 100 18A9 9 0 0012 3z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  };

  return <>{icons[tabKey] ?? null}</>;
}

export default function BottomTabBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const HIDE_ON = ['/settings', '/edit-profile', '/change-email', '/connected-apps', '/leave-pair', '/weight-log', '/workout-types', '/photo-comparison'];

  const active = PATH_TO_TAB[pathname] ?? 'home';
  const activeIndex = TAB_KEYS.indexOf(active);

  const barWidth = width - 32;
  const itemWidth = (barWidth - paddingH * 2) / TAB_KEYS.length;

  const slideAnim = useRef(new Animated.Value(paddingH + activeIndex * itemWidth)).current;
  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const dragIndexRef = useRef(activeIndex);

  const snapToIndex = useCallback((index: number, navigate = true, fromDrag = false) => {
    const toX = paddingH + index * itemWidth;
    const distance = Math.abs(index - dragIndexRef.current);
    const stretch = fromDrag ? 1 : 1 + Math.min(distance, 3) * 0.3;

    Animated.parallel([
      Animated.spring(slideAnim, { toValue: toX, useNativeDriver: true, stiffness: 300, damping: 22, mass: 0.8 }),
      Animated.sequence([
        Animated.timing(scaleX, { toValue: stretch, duration: 80, useNativeDriver: true }),
        Animated.spring(scaleX, { toValue: 1, useNativeDriver: true, stiffness: 400, damping: 20 }),
      ]),
      Animated.spring(scaleY, { toValue: 1, useNativeDriver: true, stiffness: 300, damping: 20 }),
    ]).start();

    dragIndexRef.current = index;
    if (navigate) router.replace(ROUTES[TAB_KEYS[index]] as any);
  }, [itemWidth, router]);

  useEffect(() => {
    snapToIndex(activeIndex, false);
    dragIndexRef.current = activeIndex;
  }, [activeIndex, itemWidth]);

  const pressScales = useRef(TAB_KEYS.map(() => new Animated.Value(1))).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 6,
      onPanResponderGrant: () => {
        Animated.spring(scaleY, { toValue: 1.08, useNativeDriver: true, stiffness: 300, damping: 20 }).start();
      },
      onPanResponderMove: (_, gs) => {
        const baseX = paddingH + dragIndexRef.current * itemWidth;
        const newX = Math.max(paddingH, Math.min(baseX + gs.dx, paddingH + (TAB_KEYS.length - 1) * itemWidth));
        slideAnim.setValue(newX);
      },
      onPanResponderRelease: (_, gs) => {
        const baseX = paddingH + dragIndexRef.current * itemWidth;
        const finalX = baseX + gs.dx;
        const nearestIndex = Math.round((finalX - paddingH) / itemWidth);
        const clamped = Math.max(0, Math.min(TAB_KEYS.length - 1, nearestIndex));
        snapToIndex(clamped, true, true);
      },
    })
  ).current;

  if (HIDE_ON.includes(pathname)) return null;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 6, 0) }]}>
      <View style={[styles.bar, { width: barWidth }]} {...panResponder.panHandlers}>
        <Animated.View
          style={[
            styles.pill,
            {
              width: itemWidth,
              transform: [{ translateX: slideAnim }, { scaleX }, { scaleY }],
            },
          ]}
        />
        {TAB_KEYS.map((key, i) => {
          const isActive = key === active;
          const pressScale = pressScales[i];

          return (
            <TouchableOpacity
              key={key}
              style={[styles.item, { width: itemWidth }]}
              activeOpacity={1}
              onPress={() => snapToIndex(i, true)}
              onLongPress={() => {
                Animated.spring(pressScale, { toValue: 1.12, useNativeDriver: true, stiffness: 300, damping: 15 }).start();
              }}
              onPressOut={() => {
                Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, stiffness: 300, damping: 20 }).start();
              }}
              delayLongPress={120}
            >
              <Animated.View style={[styles.iconWrap, { transform: [{ scale: pressScale }] }]}>
                <TabIcon tabKey={key} active={isActive} />
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a0a12',
    borderRadius: 32,
    height: 60,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  pill: {
    position: 'absolute',
    height: 50,
    borderRadius: 25,
    backgroundColor: '#252530',
    top: 4,
    left: 0,
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
  },
  iconWrap: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
  },
});
