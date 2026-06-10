/**
 * 공휴일 데이터 서비스
 * 1순위: GitHub에 저장된 JSON 파일
 * 2순위: 공공데이터포털 API 직접 호출
 */

const API_KEY = '4e660404d3aff5f7a49e5fd725387c613eef097a2f51f9da4bd381ae7a9b0ace';
const BASE_URL = 'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo';
const GITHUB_RAW_URL = 'https://raw.githubusercontent.com/pilyeooong/holiday-crawler/master';

/**
 * 특정 연도/월의 공휴일 데이터 조회
 * @param {number} year - 조회 연도
 * @param {number} [month] - 조회 월 (1-12), 생략 시 해당 월만 조회
 * @returns {Promise<Array>} 공휴일 목록
 */
export const fetchHolidaysFromApi = async (year, month = null) => {
  const params = new URLSearchParams({
    serviceKey: API_KEY,
    solYear: String(year),
    numOfRows: '50',
    pageNo: '1',
    _type: 'json',
  });

  if (month) {
    params.append('solMonth', String(month).padStart(2, '0'));
  }

  const url = `${BASE_URL}?${params.toString()}`;

  try {
    // fetch의 timeout 옵션은 브라우저/React Native 기본 fetch에서 지원되지 않음
    // AbortController를 사용해 타임아웃 구현
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    let response;
    try {
      response = await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const items = data?.response?.body?.items;

    if (!items) {
      return [];
    }

    let itemList = items.item || [];

    // 단일 항목인 경우 배열로 변환
    if (!Array.isArray(itemList)) {
      itemList = [itemList];
    }

    // isHoliday가 'Y'인 항목만 필터링 후 형식 변환
    const holidays = itemList
      .filter((item) => item.isHoliday === 'Y')
      .map((item) => ({
        dateName: item.dateName,
        locdate: item.locdate,
        date: formatLocdate(item.locdate),
        isHoliday: item.isHoliday,
      }));

    return holidays;
  } catch (error) {
    console.error('API 요청 오류:', error);
    throw error;
  }
};

/**
 * YYYYMMDD 형식을 YYYY-MM-DD로 변환
 * @param {number} locdate - YYYYMMDD 형식의 날짜
 * @returns {string} YYYY-MM-DD 형식의 날짜
 */
const formatLocdate = (locdate) => {
  if (!locdate) return '';
  const dateStr = String(locdate);
  return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
};

/**
 * GitHub에 저장된 JSON 파일에서 공휴일 조회
 * @param {number} year - 조회 연도
 * @returns {Promise<Array>} 공휴일 목록
 */
const fetchFromGitHub = async (year) => {
  const url = `${GITHUB_RAW_URL}/holidays_${year}.json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`GitHub JSON not found: ${response.status}`);
  }

  const data = await response.json();
  return data.holidays || [];
};

/**
 * API를 통해 공휴일 조회 (월별 순차 조회 후 병합)
 * @param {number} year - 조회 연도
 * @returns {Promise<Array>} 공휴일 목록
 */
const fetchFromApi = async (year) => {
  const allHolidays = [];
  const errors = [];

  // 12개월 순차 조회 (API 호출 제한 고려)
  for (let month = 1; month <= 12; month++) {
    try {
      const holidays = await fetchHolidaysFromApi(year, month);
      allHolidays.push(...holidays);
      // API 호출 간 간격 (rate limiting 대응)
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.warn(`${year}년 ${month}월 조회 실패:`, error.message);
      errors.push({ month, error: error.message });
    }
  }

  // 중복 제거 및 날짜순 정렬
  const seen = new Set();
  const uniqueHolidays = allHolidays
    .sort((a, b) => a.locdate - b.locdate)
    .filter((h) => {
      if (seen.has(h.locdate)) {
        return false;
      }
      seen.add(h.locdate);
      return true;
    });

  if (errors.length > 0 && uniqueHolidays.length === 0) {
    throw new Error(`${year}년 공휴일 데이터 조회 실패`);
  }

  return uniqueHolidays;
};

/**
 * 특정 연도의 전체 공휴일 조회
 * 1순위: GitHub JSON 파일 (이미 저장된 데이터)
 * 2순위: 공공데이터포털 API (저장된 데이터 없을 경우)
 * @param {number} year - 조회 연도
 * @returns {Promise<Array>} 해당 연도의 전체 공휴일 목록
 */
export const fetchYearHolidays = async (year) => {
  // 1순위: GitHub JSON 파일 시도
  try {
    console.log(`📂 ${year}년: GitHub JSON 조회 시도...`);
    const holidays = await fetchFromGitHub(year);
    console.log(`✅ ${year}년: GitHub JSON에서 ${holidays.length}개 공휴일 로드`);
    return holidays;
  } catch (err) {
    console.log(`📡 ${year}년: GitHub JSON 없음, API 호출...`);
  }

  // 2순위: 공공데이터포털 API 호출
  try {
    const holidays = await fetchFromApi(year);
    console.log(`✅ ${year}년: API에서 ${holidays.length}개 공휴일 로드`);
    return holidays;
  } catch (err) {
    console.error(`❌ ${year}년: 데이터 조회 실패`, err.message);
    throw err;
  }
};
