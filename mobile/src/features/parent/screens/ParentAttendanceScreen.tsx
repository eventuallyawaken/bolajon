import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, CalendarCheck2 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { useParentChildren, useChildAttendanceHistory } from '../hooks/useParentQueries';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Badge } from '../../../shared/ui/Badge';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const ParentAttendanceScreen: React.FC = () => {
  const c = useThemeColors();
  const { activeChildId, setActiveChildId } = useAuthStore();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  const historyQuery = useChildAttendanceHistory(selectedChild?.id, month);
  const data = historyQuery.data;

  if (historyQuery.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Davomat tarixi yuklanmoqda..." />
      </SafeAreaView>
    );
  }
  if (historyQuery.isError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <ErrorState message={extractApiError(historyQuery.error)} onRetry={() => historyQuery.refetch()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={historyQuery.isRefetching} onRefresh={() => { void historyQuery.refetch(); }} colors={[c.primary]} />
        }
      >
        <ScreenHeader
          title="Davomat Kalendari"
          subtitle={selectedChild ? `${selectedChild.fullName} — ${month}` : month}
          rightAction={<NotificationBellButton />}
        />

        <ChildSelectorPill
          childrenList={childrenList}
          selectedChildId={selectedChild?.id || ''}
          onSelectChild={setActiveChildId}
        />

        <View style={[styles.monthBar, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <TouchableOpacity onPress={() => setMonth((m) => shiftMonth(m, -1))} style={styles.arrowBtn}>
            <ChevronLeft size={20} color={c.textPrimary} />
          </TouchableOpacity>
          <View style={styles.monthLabelRow}>
            <CalendarCheck2 size={16} color={c.primary} />
            <Text style={[styles.monthText, { color: c.textPrimary }]}>{month}</Text>
          </View>
          <TouchableOpacity onPress={() => setMonth((m) => shiftMonth(m, 1))} style={styles.arrowBtn}>
            <ChevronRight size={20} color={c.textPrimary} />
          </TouchableOpacity>
        </View>

        {data?.summary && (
          <View style={styles.summaryRow}>
            <View style={[styles.sumBox, { backgroundColor: c.successBg }]}>
              <Text style={[styles.sumNum, { color: c.successText }]}>{data.summary.presentDays}</Text>
              <Text style={[styles.sumLabel, { color: c.textSecondary }]}>Keldi</Text>
            </View>
            <View style={[styles.sumBox, { backgroundColor: c.warningBg }]}>
              <Text style={[styles.sumNum, { color: c.warningText }]}>{data.summary.lateDays}</Text>
              <Text style={[styles.sumLabel, { color: c.textSecondary }]}>Kechikdi</Text>
            </View>
            <View style={[styles.sumBox, { backgroundColor: c.dangerBg }]}>
              <Text style={[styles.sumNum, { color: c.dangerText }]}>{data.summary.absentDays}</Text>
              <Text style={[styles.sumLabel, { color: c.textSecondary }]}>Kelmadi</Text>
            </View>
          </View>
        )}

        {(data?.records || []).length === 0 ? (
          <Text style={[styles.empty, { color: c.textMuted }]}>Bu oy uchun davomat yozuvlari topilmadi</Text>
        ) : (
          (data?.records || []).map((rec) => {
            const st = String(rec.status || '').toLowerCase();
            const label = st === 'present' ? 'Keldi' : st === 'late' ? 'Kechikdi' : st === 'excused' ? 'Sababli' : 'Kelmadi';
            const variant = st === 'present' ? 'success' : st === 'late' ? 'warning' : st === 'excused' ? 'info' : 'danger';
            return (
              <View key={rec.id} style={[styles.rowCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recDate, { color: c.textPrimary }]}>
                    {rec.date} {rec.checkTime ? `• ${rec.checkTime}` : ''}
                  </Text>
                  <Text style={[styles.recMeta, { color: c.textSecondary }]}>
                    Harorat: {Number(rec.temperature ?? 36.6).toFixed(1)}°C • Holat: {rec.healthStatus || 'healthy'}
                  </Text>
                  {rec.notes ? <Text style={[styles.recNote, { color: c.textMuted }]}>{rec.notes}</Text> : null}
                </View>
                <Badge label={label} variant={variant} />
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.md },
  arrowBtn: { padding: 6 },
  monthLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  monthText: { fontSize: typography.base, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  sumBox: { flex: 1, paddingVertical: 10, borderRadius: radius.lg, alignItems: 'center' },
  sumNum: { fontSize: typography.xl, fontWeight: '800' },
  sumLabel: { fontSize: 11, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontSize: typography.sm },
  rowCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.sm, gap: spacing.sm },
  recDate: { fontSize: typography.sm, fontWeight: '700' },
  recMeta: { fontSize: typography.xs, marginTop: 2 },
  recNote: { fontSize: 11, marginTop: 4 },
});
