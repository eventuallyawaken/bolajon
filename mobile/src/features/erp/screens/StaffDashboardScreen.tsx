import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart3, Send, Wallet, Building2 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import { telegramApi } from '../../../shared/api/sharedServices';
import { useDashboard, useErpBranches, useInvalidateErp } from '../hooks/useErpQueries';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const StaffDashboardScreen: React.FC = () => {
  const c = useThemeColors();
  const { user, role, activeBranchId, setActiveBranchId } = useAuthStore();
  const dashQuery = useDashboard(activeBranchId);
  const branchesQuery = useErpBranches();
  const invalidate = useInvalidateErp();
  const [sendingTg, setSendingTg] = useState(false);

  if (dashQuery.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Boshqaruv paneli yuklanmoqda..." />
      </SafeAreaView>
    );
  }
  if (dashQuery.isError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <ErrorState message={extractApiError(dashQuery.error)} onRetry={() => dashQuery.refetch()} />
      </SafeAreaView>
    );
  }

  const data = dashQuery.data;
  const branches = branchesQuery.data || [];

  const handleSendDirectorSummary = async () => {
    setSendingTg(true);
    try {
      const res = await telegramApi.sendDirectorSummary();
      Alert.alert('Telegram Svodka', res.message);
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSendingTg(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={dashQuery.isRefetching} onRefresh={() => { dashQuery.refetch(); branchesQuery.refetch(); }} colors={[c.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Boshqaruv Paneli"
          subtitle={`${user?.fullName || ''} • ${
            data?.hasBranches && data.branchName
              ? data.branchName
              : data?.organizationName || user?.tenantName || 'Bolajon ERP'
          }`}
          rightAction={<NotificationBellButton />}
        />

        {role === 'director' && data?.hasBranches && branches.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
            {branches.map((b) => {
              const active = (activeBranchId || branches[0]?.id) === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => {
                    setActiveBranchId(b.id);
                    invalidate();
                  }}
                  style={[styles.branchPill, { backgroundColor: active ? c.primary : c.surface, borderColor: active ? c.primary : c.borderLight }]}
                >
                  <Building2 size={13} color={active ? '#FFF' : c.textSecondary} />
                  <Text style={{ color: active ? '#FFF' : c.textPrimary, fontSize: 12, fontWeight: '700' }}>{b.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.kpiGrid}>
          {(data?.kpis || []).map((k) => (
            <View key={k.id} style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <Text style={[styles.kpiLabel, { color: c.textSecondary }]}>{k.label}</Text>
              <Text style={[styles.kpiVal, { color: c.primary }]}>{k.value}</Text>
              <Text style={[styles.kpiSub, { color: c.textMuted }]}>{k.subValue}</Text>
            </View>
          ))}
        </View>

        {data?.financeSummary && (
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.cardHeader}>
              <Wallet size={17} color={c.primary} />
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Oylik Moliyaviy Holat (P&L)</Text>
            </View>
            <View style={styles.finRow}>
              <Text style={[styles.finLabel, { color: c.textSecondary }]}>Tushum:</Text>
              <Text style={[styles.finVal, { color: c.successText }]}>{formatCurrency(data.financeSummary.monthlyRevenue)}</Text>
            </View>
            <View style={styles.finRow}>
              <Text style={[styles.finLabel, { color: c.textSecondary }]}>Xarajatlar:</Text>
              <Text style={[styles.finVal, { color: c.dangerText }]}>{formatCurrency(data.financeSummary.monthlyExpenses)}</Text>
            </View>
            <View style={styles.finRow}>
              <Text style={[styles.finLabel, { color: c.textSecondary }]}>Sof qoldiq:</Text>
              <Text style={[styles.finVal, { color: c.primary }]}>{formatCurrency(data.financeSummary.netBalance)}</Text>
            </View>
            <View style={styles.finRow}>
              <Text style={[styles.finLabel, { color: c.textSecondary }]}>Kutilayotgan cheklar:</Text>
              <Text style={[styles.finVal, { color: c.warningText }]}>{data.financeSummary.pendingReceiptsCount} ta</Text>
            </View>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.cardHeader}>
            <BarChart3 size={17} color={c.primary} />
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Guruhlar bo‘yicha davomat</Text>
          </View>
          {(data?.groupAttendance || []).length === 0 ? (
            <Text style={{ fontSize: typography.xs, color: c.textMuted }}>Hozircha ma’lumot yo‘q</Text>
          ) : (
            (data?.groupAttendance || []).map((g) => (
              <View key={g.id} style={styles.grpRow}>
                <View style={styles.grpTop}>
                  <Text style={[styles.grpName, { color: c.textPrimary }]}>{g.groupName}</Text>
                  <Text style={[styles.grpNum, { color: c.primary }]}>
                    {g.presentCount}/{g.totalCount} ({g.percent}%)
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: c.subtle }]}>
                  <View style={[styles.barFill, { width: `${Math.min(100, g.percent)}%`, backgroundColor: c.primary }]} />
                </View>
              </View>
            ))
          )}
        </View>

        <Button
          title="19:00 Direktor Svodkasini Telegramga yuborish"
          icon={<Send size={15} color="#FFF" />}
          loading={sendingTg}
          onPress={handleSendDirectorSummary}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  branchPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, marginRight: 8 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  kpiCard: { width: '48%', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  kpiLabel: { fontSize: typography.xs, fontWeight: '600' },
  kpiVal: { fontSize: typography.lg, fontWeight: '800', marginTop: 4 },
  kpiSub: { fontSize: 11, marginTop: 2 },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  finRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  finLabel: { fontSize: typography.xs },
  finVal: { fontSize: typography.xs, fontWeight: '800' },
  grpRow: { marginBottom: spacing.sm },
  grpTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  grpName: { fontSize: typography.xs, fontWeight: '700' },
  grpNum: { fontSize: typography.xs, fontWeight: '700' },
  barTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
});
