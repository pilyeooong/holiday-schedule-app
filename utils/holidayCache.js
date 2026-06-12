/**
 * 공휴일 영속 캐시 (AsyncStorage)
 * 네트워크 실패(오프라인) 시 마지막으로 성공한 데이터를 폴백으로 제공한다.
 * 온라인일 때는 항상 네트워크 데이터로 덮어쓰므로 별도 만료 정책은 두지 않는다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = 'holidays_v1_';
const cacheKey = (year) => `${CACHE_PREFIX}${year}`;

/**
 * 특정 연도 공휴일을 영속 캐시에 저장 (실패해도 앱 흐름에 영향 없음)
 * @param {number} year
 * @param {Array} holidays
 */
export const saveHolidaysToCache = async (year, holidays) => {
  try {
    await AsyncStorage.setItem(cacheKey(year), JSON.stringify(holidays));
  } catch (e) {
    console.warn(`공휴일 캐시 저장 실패 (${year}):`, e.message);
  }
};

/**
 * 특정 연도 공휴일을 영속 캐시에서 조회
 * @param {number} year
 * @returns {Promise<Array|null>} 캐시된 목록 또는 없으면 null
 */
export const loadHolidaysFromCache = async (year) => {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(year));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    console.warn(`공휴일 캐시 읽기 실패 (${year}):`, e.message);
    return null;
  }
};
