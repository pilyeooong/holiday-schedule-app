// 공휴일 데이터 조회 함수 (GitHub JSON 우선, 없으면 API 호출)
export { fetchYearHolidays } from './holidayApi';

// Helper function to check if holiday is substitute
export const isSubstituteHoliday = (dateName) => {
  return dateName.includes('대체공휴일');
};

// Helper function to get clean holiday name
export const getCleanHolidayName = (dateName) => {
  return dateName.replace(/대체공휴일\((.*?)\)/, '$1 대체');
};

// YYYY-MM-DD 문자열을 로컬 날짜로 파싱 (new Date('YYYY-MM-DD')는 UTC 기준으로 파싱되어
// 한국(UTC+9) 환경에서 getDay/getDate 등이 하루 밀릴 수 있음)
const parseLocalDate = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// Format date to Korean style
export const formatDate = (dateStr) => {
  const date = parseLocalDate(dateStr);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const dayOfWeek = dayNames[date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${dayOfWeek})`;
};

// Calculate days until a date
export const getDaysUntil = (dateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = parseLocalDate(dateStr);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};
