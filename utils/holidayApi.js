/**
 * 공휴일 데이터 서비스
 * GitHub(holiday-crawler)에 사전 수집·저장된 연도별 JSON 파일에서 조회한다.
 * 각 항목 형식: { dateName, locdate, date(YYYY-MM-DD), isHoliday }
 */

import { saveHolidaysToCache, loadHolidaysFromCache } from './holidayCache';

const GITHUB_RAW_URL = 'https://raw.githubusercontent.com/pilyeooong/holiday-crawler/master';

// 네트워크 타임아웃 (ms) — 기본 fetch는 timeout 옵션을 지원하지 않아 AbortController 사용
const FETCH_TIMEOUT_MS = 10000;

/**
 * 특정 연도의 공휴일 조회 (네트워크 우선 → 오프라인 영속 캐시 폴백)
 * 1순위: GitHub JSON (성공 시 영속 캐시에 저장)
 * 2순위: AsyncStorage 영속 캐시 (네트워크 실패 시 오프라인 폴백)
 * @param {number} year - 조회 연도
 * @returns {Promise<Array>} 해당 연도의 전체 공휴일 목록
 */
export const fetchYearHolidays = async (year) => {
  const url = `${GITHUB_RAW_URL}/holidays_${year}.json`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const holidays = data.holidays || [];

    // 네트워크 성공 → 오프라인 대비 영속 캐시에 저장 (fire-and-forget)
    saveHolidaysToCache(year, holidays);

    return holidays;
  } catch (err) {
    // 네트워크 실패 → 영속 캐시 폴백 (오프라인 모드)
    const cached = await loadHolidaysFromCache(year);
    if (cached) {
      console.log(`📦 ${year}년: 오프라인 캐시에서 ${cached.length}개 로드`);
      return cached;
    }

    console.error(`❌ ${year}년 공휴일 데이터 조회 실패:`, err.message);
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
};
