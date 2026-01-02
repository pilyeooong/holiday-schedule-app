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
import { Calendar } from './components/Calendar';
import { HolidayList } from './components/HolidayList';
import { VacationRecommendations } from './components/VacationRecommendations';
import { AdBanner } from './components/AdBanner';
import { fetchYearHolidays, getHolidaysFallbackUrl } from './utils/holidayData';

// 미리 로드할 연도 범위 (현재 연도 기준 전후)
const PREFETCH_YEARS_BEFORE = 3;
const PREFETCH_YEARS_AFTER = 2;

export default function App() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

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
      // 공공데이터포털 API 직접 호출
      const holidayData = await fetchYearHolidays(year);

      // 캐시에 저장
      holidaysCache.current[year] = holidayData;
      setHolidays(holidayData);
      setError(null);
    } catch (err) {
      console.warn(`API 호출 실패, fallback 시도:`, err.message);

      // Fallback: GitHub raw JSON 사용
      try {
        const response = await fetch(getHolidaysFallbackUrl(year));
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        const holidayData = data.holidays || [];

        holidaysCache.current[year] = holidayData;
        setHolidays(holidayData);
        setError(null);
      } catch (fallbackErr) {
        console.error(`Fallback도 실패:`, fallbackErr);
        holidaysCache.current[year] = [];
        setHolidays([]);
        setError(`${year}년 공휴일 데이터를 불러오는데 실패했습니다`);
      }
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
    } catch (err) {
      // Fallback 시도
      try {
        const response = await fetch(getHolidaysFallbackUrl(year));
        if (response.ok) {
          const data = await response.json();
          holidaysCache.current[year] = data.holidays || [];
        }
      } catch {
        // 실패해도 무시 (백그라운드 로드)
      }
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

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ef4444" />
        <Text style={styles.loadingText}>공휴일 정보를 불러오는 중...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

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
            <Text style={styles.headerIconText}>📅</Text>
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

      {/* Ad Banner */}
      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  errorContainer: {
    flex: 1,
    backgroundColor: '#f0f4ff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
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
  headerIconText: {
    fontSize: 28,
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
});
