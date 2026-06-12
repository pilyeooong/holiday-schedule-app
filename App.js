import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { CustomSplash } from './components/CustomSplash';
import { Calendar } from './components/Calendar';
import { HolidayList } from './components/HolidayList';
import { VacationRecommendations } from './components/VacationRecommendations';
import { AdBanner, useInterstitialAd } from './components/AdBanner';
import { fetchYearHolidays } from './utils/holidayData';

// 미리 로드할 연도 범위 (현재 연도 기준 전후)
const PREFETCH_YEARS_BEFORE = 2;
const PREFETCH_YEARS_AFTER = 2;

// 캐시 최대 저장 연도 수 (메모리 누수 방지)
const MAX_CACHE_SIZE = 10;

export default function App() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // 커스텀 스플래시 애니메이션 완료 여부 (네이티브 스플래시 미사용)
  const [splashDone, setSplashDone] = useState(false);

  // 전면광고 (첫 월 이동 시 1회 표시 - Apple 가이드라인 4 준수)
  const { showInterstitial } = useInterstitialAd();

  // 연도별 공휴일 캐시
  const holidaysCache = useRef({});
  const prefetchStarted = useRef(false);

  const fetchHolidays = async (year, forceRefresh = false) => {
    // 캐시에 있고 강제 새로고침이 아니면 캐시 사용
    if (!forceRefresh && holidaysCache.current[year]) {
      setHolidays(holidaysCache.current[year]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      // GitHub JSON 우선, 없으면 API 호출 (holidayApi.js에서 처리)
      const holidayData = await fetchYearHolidays(year);

      // 캐시 크기 초과 시 가장 오래된 항목 제거 (메모리 누수 방지)
      const cachedYears = Object.keys(holidaysCache.current);
      if (cachedYears.length >= MAX_CACHE_SIZE) {
        const oldestYear = cachedYears.sort((a, b) => Number(a) - Number(b))[0];
        delete holidaysCache.current[oldestYear];
      }

      // 캐시에 저장
      holidaysCache.current[year] = holidayData;
      setHolidays(holidayData);
      setError(null);
    } catch (err) {
      console.error(`${year}년 데이터 조회 실패:`, err.message);
      holidaysCache.current[year] = [];
      setHolidays([]);
      setError(`${year}년 공휴일 데이터를 불러오는데 실패했습니다`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 단일 연도 데이터 백그라운드 로드 (UI 업데이트 없음)
  const fetchYearSilently = async (year) => {
    if (holidaysCache.current[year]) return;

    try {
      const holidayData = await fetchYearHolidays(year);
      holidaysCache.current[year] = holidayData;
    } catch {
      // 실패해도 무시 (백그라운드 로드)
    }
  };

  // 여러 연도 백그라운드 미리 로드
  const prefetchYears = async (baseYear) => {
    const years = [];
    for (let i = PREFETCH_YEARS_BEFORE; i >= 1; i--) {
      years.push(baseYear - i);
    }
    for (let i = 1; i <= PREFETCH_YEARS_AFTER; i++) {
      years.push(baseYear + i);
    }

    console.log(`📅 백그라운드 로드 시작: ${years.join(', ')}년`);

    // 순차적으로 로드 (API rate limiting 대응)
    for (const year of years) {
      await fetchYearSilently(year);
      // 연도 간 간격
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    console.log(`✅ 백그라운드 로드 완료`);
  };

  // 초기 로드: 현재 연도 먼저 로드 후 나머지 연도 백그라운드 로드
  useEffect(() => {
    const initializeData = async () => {
      await fetchHolidays(currentYear);

      // 백그라운드 prefetch (한 번만 실행)
      if (!prefetchStarted.current) {
        prefetchStarted.current = true;
        prefetchYears(currentYear);
      }
    };

    initializeData();
  }, []);

  // 연도 변경 시 데이터 fetch
  useEffect(() => {
    if (!loading) {
      fetchHolidays(currentYear);
    }
  }, [currentYear]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchHolidays(currentYear, true);
  };

  const handleMonthChange = (year, month) => {
    // 첫 월 이동 시 전면광고 1회 표시 (자연스러운 콘텐츠 전환점 - Apple 가이드라인 4 준수)
    showInterstitial();

    setCurrentYear(year);
    setCurrentMonth(month);
  };

  // Calculate statistics
  const totalHolidays = holidays.length;
  const upcomingHolidays = holidays.filter((h) => {
    const holidayDate = new Date(h.date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return holidayDate >= now;
  }).length;

  return (
    <View style={styles.root}>
      {loading ? (
        <SafeAreaView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ef4444" />
          <Text style={styles.loadingText}>공휴일 정보를 불러오는 중...</Text>
        </SafeAreaView>
      ) : (
        <SafeAreaView style={styles.container}>
          <StatusBar style="dark" />

      {/* 에러 배너 (데이터 로드 실패 시 상단 표시) */}
      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color="#dc2626" />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="calendar" size={28} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>휴일 달력</Text>
            <Text style={styles.headerSubtitle}>공휴일 & 연휴 계획</Text>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.statCardTotal]}>
            <Text style={styles.statLabel}>{currentYear}년 전체</Text>
            <Text style={[styles.statValue, styles.statValueRed]}>{totalHolidays}</Text>
            <Text style={styles.statUnit}>일</Text>
          </View>

          <View style={[styles.statCard, styles.statCardRemain]}>
            <Text style={styles.statLabel}>남은 휴일</Text>
            <Text style={[styles.statValue, styles.statValueGreen]}>
              {upcomingHolidays}
            </Text>
            <Text style={styles.statUnit}>일</Text>
          </View>
        </View>

        {/* Calendar */}
        <Calendar
          year={currentYear}
          month={currentMonth}
          holidays={holidays}
          onMonthChange={handleMonthChange}
        />

        {/* Holiday List */}
        <HolidayList
          year={currentYear}
          month={currentMonth}
          holidays={holidays}
        />

        {/* Vacation Recommendations */}
        <VacationRecommendations
          year={currentYear}
          month={currentMonth}
          holidays={holidays}
        />

        {/* Footer */}
        <Text style={styles.footer}>{currentYear}년 대한민국 공휴일 기준</Text>
      </ScrollView>

          {/* Ad Banner — 스플래시 종료 후 마운트하여 ATT/광고 초기화를 콘텐츠 노출 뒤로 지연 */}
          {splashDone && <AdBanner />}
        </SafeAreaView>
      )}

      {/* 커스텀 스플래시 (네이티브 스플래시 미사용, 애니메이션 오버레이) */}
      {!splashDone && (
        <CustomSplash onFinish={() => setSplashDone(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f0f4ff',
  },
  container: {
    flex: 1,
    backgroundColor: '#f0f4ff',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f0f4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 20,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statCardTotal: {
    backgroundColor: '#fef3f2',
    borderColor: '#fecaca',
  },
  statCardRemain: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
  },
  statValueRed: {
    color: '#dc2626',
  },
  statValueGreen: {
    color: '#16a34a',
  },
  statUnit: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9ca3af',
    paddingVertical: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fef2f2',
    borderBottomWidth: 1,
    borderBottomColor: '#fecaca',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorBannerText: {
    fontSize: 13,
    color: '#dc2626',
    textAlign: 'center',
  },
});
