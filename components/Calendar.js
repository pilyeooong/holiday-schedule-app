import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getCleanHolidayName } from '../utils/holidayData';

const MONTH_NAMES = [
  '1월', '2월', '3월', '4월', '5월', '6월',
  '7월', '8월', '9월', '10월', '11월', '12월',
];

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

export function Calendar({ year, month, holidays, onMonthChange }) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const goToToday = () => {
    const now = new Date();
    onMonthChange(now.getFullYear(), now.getMonth());
  };

  const prevMonth = () => {
    if (month === 0) {
      onMonthChange(year - 1, 11);
    } else {
      onMonthChange(year, month - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      onMonthChange(year + 1, 0);
    } else {
      onMonthChange(year, month + 1);
    }
  };

  const isHoliday = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.find((h) => h.date === dateStr);
  };

  const getDayOfWeek = (day) => {
    return new Date(year, month, day).getDay();
  };

  const today = new Date();
  const isToday = (day) =>
    today.getFullYear() === year &&
    today.getMonth() === month &&
    today.getDate() === day;

  const renderDays = () => {
    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.dayCell} />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const holiday = isHoliday(day);
      const dayOfWeek = getDayOfWeek(day);
      const isTodayDay = isToday(day);
      const isSunday = dayOfWeek === 0;
      const isSaturday = dayOfWeek === 6;

      days.push(
        <View
          key={day}
          style={[
            styles.dayCell,
            holiday && styles.holidayCell,
            (isSaturday || isSunday) && !holiday && styles.weekendCell,
            isTodayDay && styles.todayCell,
          ]}
        >
          <Text
            style={[
              styles.dayText,
              (holiday || isSunday) && styles.sundayText,
              isSaturday && !holiday && styles.saturdayText,
              isTodayDay && styles.todayText,
            ]}
          >
            {day}
          </Text>
          {holiday && (
            <Text style={styles.holidayName} numberOfLines={1}>
              {getCleanHolidayName(holiday.dateName)}
            </Text>
          )}
        </View>
      );
    }

    return days;
  };

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={prevMonth}
          style={styles.navButton}
          accessibilityLabel="이전 달"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.navButtonText}>{'‹'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={goToToday}
          style={styles.titleContainer}
          accessibilityLabel={`${year}년 ${MONTH_NAMES[month]}, 오늘로 이동`}
          accessibilityRole="button"
        >
          <Text style={styles.title}>
            {year}년 {MONTH_NAMES[month]}
          </Text>
          <Text style={styles.todayButton}>오늘로 이동</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={nextMonth}
          style={styles.navButton}
          accessibilityLabel="다음 달"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.navButtonText}>{'›'}</Text>
        </TouchableOpacity>
      </View>

      {/* Day names */}
      <View style={styles.weekRow}>
        {DAY_NAMES.map((name, index) => (
          <View key={name} style={styles.dayNameCell}>
            <Text
              style={[
                styles.dayNameText,
                index === 0 && styles.sundayText,
                index === 6 && styles.saturdayText,
              ]}
            >
              {name}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.divider} />

      {/* Days grid */}
      <View style={styles.daysGrid}>{renderDays()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 20,
    color: '#374151',
    fontWeight: '600',
  },
  titleContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  todayButton: {
    fontSize: 12,
    color: '#3b82f6',
    marginTop: 2,
    fontWeight: '500',
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayNameCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  dayNameText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 8,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 52,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 10,
    borderRadius: 8,
    marginBottom: 4,
  },
  holidayCell: {
    backgroundColor: '#fef2f2',
  },
  weekendCell: {
    backgroundColor: '#f9fafb',
  },
  todayCell: {
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  dayText: {
    fontSize: 17,
    color: '#374151',
    fontWeight: '500',
  },
  sundayText: {
    color: '#ef4444',
  },
  saturdayText: {
    color: '#3b82f6',
  },
  todayText: {
    fontWeight: 'bold',
  },
  holidayName: {
    fontSize: 9,
    color: '#dc2626',
    textAlign: 'center',
    marginTop: 2,
    paddingHorizontal: 2,
  },
});
