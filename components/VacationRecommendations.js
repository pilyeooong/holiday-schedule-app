import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getCleanHolidayName } from '../utils/holidayData';

// 날짜 유틸리티 함수

// YYYY-MM-DD 문자열을 로컬 날짜로 파싱
// new Date('YYYY-MM-DD')는 UTC 기준으로 파싱되어 한국(UTC+9)에서 날짜가 하루 밀릴 수 있음
const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// toISOString()은 UTC 기준이므로 한국(UTC+9)에서 자정 이후 날짜가 하루 밀릴 수 있음
// 로컬 날짜 기반으로 YYYY-MM-DD 반환
const toDateStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const isWeekend = (date) => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

const getDayName = (date) => {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return days[date.getDay()];
};

export function VacationRecommendations({ year, month, holidays }) {
  const getSuggestions = () => {
    // 현재 월의 공휴일 필터링
    // new Date('YYYY-MM-DD')는 UTC 기준 파싱으로 한국(UTC+9)에서 날짜가 밀릴 수 있으므로
    // 문자열 비교로 처리
    const monthStr = String(month + 1).padStart(2, '0');
    const monthPrefix = `${year}-${monthStr}`;
    const monthHolidays = holidays.filter((h) => h.date.startsWith(monthPrefix));

    if (monthHolidays.length === 0) return [];

    // 공휴일 날짜 Set 생성 (빠른 조회용)
    const holidaySet = new Set(holidays.map((h) => h.date));
    const isHoliday = (dateStr) => holidaySet.has(dateStr);

    // 연속된 공휴일 그룹 찾기
    // 공휴일이 바로 연속(diffDays===1)이거나 주말을 사이에 두고 붙어있는 경우(diffDays===2,3)도 같은 그룹으로 처리
    const findHolidayGroups = () => {
      const groups = [];
      const sorted = [...monthHolidays].sort(
        (a, b) => parseLocalDate(a.date) - parseLocalDate(b.date)
      );

      let currentGroup = [sorted[0]];

      for (let i = 1; i < sorted.length; i++) {
        const prevDate = parseLocalDate(sorted[i - 1].date);
        const currDate = parseLocalDate(sorted[i].date);
        const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24);

        // diffDays===1: 바로 연속
        // diffDays===2: 사이에 하루(주말 하루)만 있음 (예: 토+일 사이)
        // diffDays===3: 사이에 토+일 이틀 주말만 있음 (예: 금+다음월)
        // 주말만 끼어있는지 확인: prevDate와 currDate 사이가 모두 주말인지 체크
        let onlyWeekendBetween = false;
        if (diffDays > 1 && diffDays <= 3) {
          onlyWeekendBetween = true;
          for (let d = 1; d < diffDays; d++) {
            const between = addDays(prevDate, d);
            if (!isWeekend(between)) {
              onlyWeekendBetween = false;
              break;
            }
          }
        }

        if (diffDays === 1 || onlyWeekendBetween) {
          currentGroup.push(sorted[i]);
        } else {
          groups.push(currentGroup);
          currentGroup = [sorted[i]];
        }
      }
      groups.push(currentGroup);

      return groups;
    };

    // 연휴 확장 계산 (주말 + 공휴일 + 휴가)
    const calculateExtendedBreak = (group) => {
      const suggestions = [];
      const firstHoliday = parseLocalDate(group[0].date);
      const lastHoliday = parseLocalDate(group[group.length - 1].date);
      const holidayNames = group.map((h) => getCleanHolidayName(h.dateName));
      const mainName = holidayNames[0];

      // 이전 주말 찾기 (firstHoliday 기준으로 이전 토요일 탐색)
      // 루프 종료 시 prevWeekendStart.getDay() === 6 (토요일)이므로 추가 이동 불필요
      let prevWeekendStart = new Date(firstHoliday);
      while (prevWeekendStart.getDay() !== 6) {
        prevWeekendStart = addDays(prevWeekendStart, -1);
      }

      // 다음 주말 찾기
      let nextWeekendEnd = new Date(lastHoliday);
      while (nextWeekendEnd.getDay() !== 0) {
        nextWeekendEnd = addDays(nextWeekendEnd, 1);
      }

      // 공휴일과 이전 주말 사이 평일 (휴가 필요)
      const gapBefore = [];
      let checkDate = addDays(prevWeekendStart, 2); // 월요일부터
      while (checkDate < firstHoliday) {
        if (!isWeekend(checkDate) && !isHoliday(toDateStr(checkDate))) {
          gapBefore.push(new Date(checkDate));
        }
        checkDate = addDays(checkDate, 1);
      }

      // 공휴일과 다음 주말 사이 평일 (휴가 필요)
      // nextWeekendEnd는 일요일이므로, 토요일(nextWeekendEnd-1)까지의 평일이 gap
      const gapAfter = [];
      checkDate = addDays(lastHoliday, 1);
      while (checkDate < nextWeekendEnd) {
        if (!isWeekend(checkDate) && !isHoliday(toDateStr(checkDate))) {
          gapAfter.push(new Date(checkDate));
        }
        checkDate = addDays(checkDate, 1);
      }

      // 다음 주말 포함 여부 확인
      const nextSat = new Date(nextWeekendEnd);
      nextSat.setDate(nextWeekendEnd.getDate() - 1);

      // 추천 1: 이전 주말만 연결 (gapBefore 휴가)
      if (gapBefore.length > 0 && gapBefore.length <= 3) {
        const totalDays =
          2 + gapBefore.length + group.length; // 주말 + 휴가 + 공휴일
        suggestions.push({
          startDate: toDateStr(prevWeekendStart),
          endDate: toDateStr(lastHoliday),
          vacationDays: gapBefore.length,
          totalDays,
          vacationDates: gapBefore.map((d) => `${d.getDate()}일(${getDayName(d)})`),
          description: `${mainName} 전 ${gapBefore.length}일 휴가 → ${totalDays}일 연휴`,
        });
      }

      // 추천 2: 다음 주말만 연결 (gapAfter 휴가)
      if (gapAfter.length > 0 && gapAfter.length <= 3) {
        const totalDays =
          group.length + gapAfter.length + 2; // 공휴일 + 휴가 + 주말
        suggestions.push({
          startDate: toDateStr(firstHoliday),
          endDate: toDateStr(nextWeekendEnd),
          vacationDays: gapAfter.length,
          totalDays,
          vacationDates: gapAfter.map((d) => `${d.getDate()}일(${getDayName(d)})`),
          description: `${mainName} 후 ${gapAfter.length}일 휴가 → ${totalDays}일 연휴`,
        });
      }

      // 추천 3: 양쪽 주말 모두 연결 (최대 연휴)
      if (
        gapBefore.length > 0 &&
        gapAfter.length > 0 &&
        gapBefore.length + gapAfter.length <= 5
      ) {
        const allVacationDays = [...gapBefore, ...gapAfter];
        const totalDays =
          2 + gapBefore.length + group.length + gapAfter.length + 2;
        suggestions.push({
          startDate: toDateStr(prevWeekendStart),
          endDate: toDateStr(nextWeekendEnd),
          vacationDays: allVacationDays.length,
          totalDays,
          vacationDates: allVacationDays.map(
            (d) => `${d.getDate()}일(${getDayName(d)})`
          ),
          description: `${mainName} 전후 ${allVacationDays.length}일 휴가 → ${totalDays}일 연휴`,
          isBest: true,
        });
      }

      // 추천 4: 휴가 없이 자동 연휴 (공휴일이 주말 인접)
      const firstDay = firstHoliday.getDay();
      const lastDay = lastHoliday.getDay();

      if (firstDay === 1 && gapBefore.length === 0) {
        // 월요일 시작 → 주말 자동 연결
        suggestions.push({
          startDate: toDateStr(prevWeekendStart),
          endDate: toDateStr(lastHoliday),
          vacationDays: 0,
          totalDays: 2 + group.length,
          description: `${mainName} 자동 ${2 + group.length}일 연휴!`,
        });
      }

      if (lastDay === 5 && gapAfter.length === 0) {
        // 금요일 끝 → 주말 자동 연결
        suggestions.push({
          startDate: toDateStr(firstHoliday),
          endDate: toDateStr(nextWeekendEnd),
          vacationDays: 0,
          totalDays: group.length + 2,
          description: `${mainName} 자동 ${group.length + 2}일 연휴!`,
        });
      }

      return suggestions;
    };

    // 모든 공휴일 그룹에 대해 추천 생성
    const groups = findHolidayGroups();
    let allSuggestions = [];

    groups.forEach((group) => {
      const groupSuggestions = calculateExtendedBreak(group);
      allSuggestions = [...allSuggestions, ...groupSuggestions];
    });

    // 중복 제거 및 정렬 (효율성 기준)
    const uniqueSuggestions = allSuggestions.filter(
      (s, i, arr) =>
        arr.findIndex(
          (x) => x.startDate === s.startDate && x.endDate === s.endDate
        ) === i
    );

    return uniqueSuggestions
      .sort((a, b) => {
        // isBest 플래그가 있는 것 우선
        if (a.isBest && !b.isBest) return -1;
        if (!a.isBest && b.isBest) return 1;

        // 휴가 0일(자동 연휴) 우선
        if (a.vacationDays === 0 && b.vacationDays !== 0) return -1;
        if (a.vacationDays !== 0 && b.vacationDays === 0) return 1;

        // 효율성 (총일수/휴가일수) 높은 순
        if (a.vacationDays > 0 && b.vacationDays > 0) {
          const effA = a.totalDays / a.vacationDays;
          const effB = b.totalDays / b.vacationDays;
          if (effB !== effA) return effB - effA;
        }

        // 총 연휴일수 많은 순
        if (b.totalDays !== a.totalDays) return b.totalDays - a.totalDays;

        return a.startDate.localeCompare(b.startDate);
      })
      .slice(0, 5);
  };

  const formatDate = (dateStr) => {
    const date = parseLocalDate(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  const suggestions = getSuggestions();

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.icon}>💡</Text>
        <Text style={styles.headerText}>휴가 추천</Text>
      </View>

      {suggestions.map((suggestion, index) => (
        <View
          key={`${suggestion.startDate}-${suggestion.endDate}`}
          style={[styles.suggestionItem, suggestion.isBest && styles.bestItem]}
        >
          {suggestion.isBest && (
            <View style={styles.bestBadge}>
              <Text style={styles.bestBadgeText}>🏆 최장 연휴</Text>
            </View>
          )}

          <View style={styles.suggestionInfo}>
            <Text style={styles.description}>{suggestion.description}</Text>
            <Text style={styles.dateRange}>
              {formatDate(suggestion.startDate)} ~ {formatDate(suggestion.endDate)}
            </Text>
            {suggestion.vacationDates && suggestion.vacationDates.length > 0 && (
              <Text style={styles.vacationDates}>
                휴가: {suggestion.vacationDates.join(', ')}
              </Text>
            )}
          </View>

          <View style={styles.badgeContainer}>
            {suggestion.vacationDays > 0 ? (
              <>
                <View style={styles.vacationBadge}>
                  <Text style={styles.vacationBadgeText}>
                    휴가 {suggestion.vacationDays}일
                  </Text>
                </View>
                <View style={styles.totalBadge}>
                  <Text style={styles.totalBadgeText}>
                    총 {suggestion.totalDays}일
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.autoBadge}>
                <Text style={styles.autoBadgeText}>
                  자동 {suggestion.totalDays}일
                </Text>
              </View>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#eff6ff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  icon: {
    fontSize: 20,
    marginRight: 8,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e3a8a',
  },
  suggestionItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  bestItem: {
    borderColor: '#f59e0b',
    borderWidth: 2,
    backgroundColor: '#fffbeb',
  },
  bestBadge: {
    position: 'absolute',
    top: -10,
    right: 12,
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  bestBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  suggestionInfo: {
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
    marginBottom: 4,
  },
  dateRange: {
    fontSize: 12,
    color: '#6b7280',
  },
  vacationDates: {
    fontSize: 11,
    color: '#2563eb',
    marginTop: 4,
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  vacationBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  vacationBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1d4ed8',
  },
  totalBadge: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  totalBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
  autoBadge: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  autoBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
});
