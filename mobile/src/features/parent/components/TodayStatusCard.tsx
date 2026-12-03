import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Thermometer,
  ShieldCheck,
  Heart,
  AlertTriangle,
  FileCheck2,
} from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import type { ParentTodayAttendance } from '../types';

interface TodayStatusCardProps {
  attendance: ParentTodayAttendance | null;
}

export const TodayStatusCard: React.FC<TodayStatusCardProps> = ({ attendance }) => {
  const c = useThemeColors();

  if (!attendance) {
    return (
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
        <View style={styles.headerRow}>
          <View style={styles.titleWithIcon}>
            <Heart size={18} color={c.primary} />
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Bugungi holat</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: c.subtle, borderColor: c.borderLight }]}>
            <Clock size={14} color={c.textMuted} />
            <Text style={[styles.badgeText, { color: c.textSecondary }]}>Kutilmoqda</Text>
          </View>
        </View>
        <Text style={[styles.pendingText, { color: c.textMuted }]}>
          Bugungi davomat va ertalabki tibbiy filtr hali belgilanmagan.
        </Text>
      </View>
    );
  }

  const st = String(attendance.status || '').toLowerCase();
  const isPresent = st === 'present' || attendance.isPresent;
  const isLate = st === 'late';
  const isExcused = st === 'excused';

  const statusColor = isPresent
    ? c.successText
    : isLate
      ? c.warningText
      : isExcused
        ? c.infoText
        : c.dangerText;
  const statusBg = isPresent
    ? c.successBg
    : isLate
      ? c.warningBg
      : isExcused
        ? c.infoBg
        : c.dangerBg;
  const statusBorder = isPresent
    ? c.success
    : isLate
      ? c.warning
      : isExcused
        ? c.info
        : c.danger;
  const statusText = isPresent
    ? `Keldi${attendance.checkTime ? ` ${attendance.checkTime}` : ''}`
    : isLate
      ? `Kechikdi${attendance.checkTime ? ` ${attendance.checkTime}` : ''}`
      : isExcused
        ? 'Sababli (Kasal)'
        : 'Kelmadi';

  const IconComp = isPresent
    ? CheckCircle2
    : isLate
      ? Clock
      : isExcused
        ? FileCheck2
        : XCircle;

  const isHealthy = String(attendance.healthStatus || 'healthy').toLowerCase() === 'healthy';
  const temp = Number(attendance.temperature ?? 36.6);
  const isHighTemp = temp >= 37.2;

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <Heart size={18} color={c.primary} />
          <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Bugungi holat</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: statusBg, borderColor: statusBorder }]}>
          <IconComp size={14} color={statusColor} />
          <Text style={[styles.badgeText, { color: statusColor }]}>{statusText}</Text>
        </View>
      </View>

      <View style={[styles.filterBox, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}>
        <View style={styles.filterTopRow}>
          <View
            style={[
              styles.tempBadge,
              {
                backgroundColor: isHighTemp ? c.dangerBg : c.surface,
                borderColor: isHighTemp ? c.danger : c.borderLight,
              },
            ]}
          >
            <Thermometer size={15} color={isHighTemp ? c.danger : c.primary} />
            <Text style={[styles.tempText, { color: isHighTemp ? c.dangerText : c.textPrimary }]}>
              {temp.toFixed(1)}°C
            </Text>
          </View>

          <View style={styles.healthStatus}>
            {isHealthy ? (
              <ShieldCheck size={16} color={c.success} />
            ) : (
              <AlertTriangle size={16} color={c.warning} />
            )}
            <Text style={[styles.healthText, { color: isHealthy ? c.successText : c.warningText }]}>
              {isHealthy ? 'Sog‘lom' : attendance.healthStatus || 'Kuzatuvda'}
            </Text>
          </View>
        </View>

        {attendance.notes ? (
          <Text style={[styles.noteText, { color: c.textSecondary }]}>Izoh: {attendance.notes}</Text>
        ) : null}
        {attendance.checkedBy ? (
          <Text style={[styles.checkedBy, { color: c.textMuted }]}>
            Tekshirgan: {attendance.checkedBy}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, marginBottom: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1 },
  badgeText: { fontSize: typography.xs, fontWeight: '700' },
  pendingText: { fontSize: typography.sm, lineHeight: 20 },
  filterBox: { borderRadius: radius.lg, padding: spacing.sm, borderWidth: 1, marginTop: 4 },
  filterTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tempBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.md, borderWidth: 1 },
  tempText: { fontSize: typography.sm, fontWeight: '700' },
  healthStatus: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  healthText: { fontSize: typography.xs, fontWeight: '700' },
  noteText: { fontSize: typography.xs, marginTop: spacing.xs, lineHeight: 18 },
  checkedBy: { fontSize: 11, marginTop: 4 },
});
