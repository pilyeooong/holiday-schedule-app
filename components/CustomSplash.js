import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// 한국 공휴일 전용 앱 — 단일 로케일(ko)
const APP_NAME = '휴일 달력';
const TAGLINE = '공휴일 & 연휴 계획';

// app.json의 splash.backgroundColor와 반드시 동일해야 한다 (JS 로드 중 빈 화면과 끊김 방지)
const BG = '#f0f4ff';

/**
 * 커스텀 스플래시 오버레이
 * expo-splash-screen 없이, 앱 최초 렌더링 시 전체 화면을 덮는 절대 위치 오버레이로
 * 애니메이션을 재생한 뒤 페이드아웃하며 onFinish()를 호출한다.
 */
export function CustomSplash({ onFinish }) {
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.85)).current;
  const accentOpacity = useRef(new Animated.Value(0)).current;
  const accentScale = useRef(new Animated.Value(0.3)).current;
  const accentRotate = useRef(new Animated.Value(0)).current; // 0 → -30deg, 1 → 0deg
  const textOpacity = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const seq = Animated.sequence([
      // 1. 메인 아이콘: opacity 0→1 + scale spring 0.85→1
      Animated.parallel([
        Animated.timing(iconOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.spring(iconScale, {
          toValue: 1,
          friction: 5,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
      // 2. 보조 아이콘: scale spring 0.3→1 + rotate -30deg→0deg (opacity 동반)
      Animated.parallel([
        Animated.timing(accentOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(accentScale, {
          toValue: 1,
          friction: 4,
          tension: 90,
          useNativeDriver: true,
        }),
        Animated.timing(accentRotate, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
      ]),
      // 3. 앱 이름 + 태그라인: opacity 0→1
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      // 4. 유지
      Animated.delay(550),
      // 5. 전체 페이드아웃 → onFinish
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]);

    seq.start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => seq.stop();
  }, []);

  const rotate = accentRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-30deg', '0deg'],
  });

  return (
    <Animated.View
      style={[styles.container, { opacity: containerOpacity }]}
      pointerEvents="none"
    >
      <View style={styles.iconStack}>
        <Animated.View
          style={[
            styles.iconBadge,
            { opacity: iconOpacity, transform: [{ scale: iconScale }] },
          ]}
        >
          <Ionicons name="calendar" size={64} color="#fff" />
        </Animated.View>

        <Animated.View
          style={[
            styles.accent,
            {
              opacity: accentOpacity,
              transform: [{ scale: accentScale }, { rotate }],
            },
          ]}
        >
          <Ionicons name="sunny" size={28} color="#fff" />
        </Animated.View>
      </View>

      <Animated.View style={[styles.textWrap, { opacity: textOpacity }]}>
        <Text style={styles.appName}>{APP_NAME}</Text>
        <Text style={styles.tagline}>{TAGLINE}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    gap: 28,
  },
  iconStack: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 120,
    height: 120,
    borderRadius: 32,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  accent: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f59e0b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: BG,
  },
  textWrap: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
  },
  tagline: {
    fontSize: 15,
    color: '#6b7280',
    marginTop: 6,
  },
});
