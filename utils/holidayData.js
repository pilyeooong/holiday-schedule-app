// 공공데이터포털 API 직접 호출 함수 re-export
export { fetchYearHolidays } from './holidayApi';

// Fallback: GitHub raw URL (API 실패 시 사용)
export const getHolidaysFallbackUrl = (year) =>
  `https://raw.githubusercontent.com/pilyeooong/holiday-crawler/master/holidays_${year}.json`;

// Helper function to check if holiday is substitute
export const isSubstituteHoliday = (dateName) => {
  return dateName.includes('대체공휴일');
};

// Helper function to get clean holiday name
export const getCleanHolidayName = (dateName) => {
  return dateName.replace(/대체공휴일\((.*?)\)/, '$1 대체');
};

// Format date to Korean style
export const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const dayOfWeek = dayNames[date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${dayOfWeek})`;
};

// Calculate days until a date
export const getDaysUntil = (dateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(dateStr);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};
