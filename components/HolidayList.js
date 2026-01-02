import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getCleanHolidayName, formatDate, getDaysUntil } from '../utils/holidayData';

export function HolidayList({ year, month, holidays }) {
  // Filter holidays for current month
  const monthHolidays = holidays
    .filter((h) => {
      const holidayDate = new Date(h.date);
      return holidayDate.getFullYear() === year && holidayDate.getMonth() === month;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  if (monthHolidays.length === 0) {
    return (
      <View style={[styles.card, styles.emptyCard]}>
        <View style={styles.headerRow}>
          <Text style={styles.icon}>📅</Text>
          <Text style={styles.headerText}>이번 달 공휴일</Text>
        </View>
        <Text style={styles.emptyText}>이번 달에는 공휴일이 없습니다</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.icon}>📅</Text>
        <Text style={styles.headerText}>이번 달 공휴일</Text>
      </View>

      {monthHolidays.map((holiday, index) => {
        const daysUntil = getDaysUntil(holiday.date);
        const isPast = daysUntil < 0;
        const isToday = daysUntil === 0;

        return (
          <View
            key={index}
            style={[
              styles.holidayItem,
              isToday && styles.todayItem,
              isPast && styles.pastItem,
            ]}
          >
            <View style={styles.holidayInfo}>
              <Text style={[styles.holidayName, isPast && styles.pastText]}>
                {getCleanHolidayName(holiday.dateName)}
              </Text>
              <Text style={[styles.holidayDate, isPast && styles.pastText]}>
                {formatDate(holiday.date)}
              </Text>
            </View>

            {!isPast && (
              <View style={styles.badgeContainer}>
                {isToday ? (
                  <View style={styles.todayBadge}>
                    <Text style={styles.todayBadgeText}>오늘</Text>
                  </View>
                ) : daysUntil <= 7 ? (
                  <View style={styles.soonBadge}>
                    <Text style={styles.soonBadgeText}>D-{daysUntil}</Text>
                  </View>
                ) : (
                  <Text style={styles.daysUntilText}>{daysUntil}일 후</Text>
                )}
              </View>
            )}
          </View>
        );
      })}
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
  emptyCard: {
    backgroundColor: '#f9fafb',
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
    color: '#111827',
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    paddingVertical: 16,
  },
  holidayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  todayItem: {
    backgroundColor: '#fef2f2',
    borderColor: '#f87171',
    borderWidth: 2,
  },
  pastItem: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
    opacity: 0.6,
  },
  holidayInfo: {
    flex: 1,
  },
  holidayName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  holidayDate: {
    fontSize: 13,
    color: '#6b7280',
  },
  pastText: {
    color: '#9ca3af',
  },
  badgeContainer: {
    marginLeft: 8,
  },
  todayBadge: {
    backgroundColor: '#fecaca',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  todayBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  soonBadge: {
    backgroundColor: '#fed7aa',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  soonBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ea580c',
  },
  daysUntilText: {
    fontSize: 12,
    color: '#6b7280',
  },
});
