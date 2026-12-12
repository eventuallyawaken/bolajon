import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Plus,
  CalendarCheck,
  CreditCard,
  Users,
  CheckCircle2,
  GraduationCap,
  Send,
  Building2,
  Wallet,
  Clock,
  TrendingDown,
  Package,
  DollarSign,
} from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import { telegramApi } from '../../../shared/api/sharedServices';
import { useDashboard, useErpBranches, useInvalidateErp } from '../hooks/useErpQueries';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { MobileTealHero, type HeroActionItem } from '../../../shared/ui/MobileTealHero';
import { DashboardKpiStrip, type StripKpiItem } from '../components/DashboardKpiStrip';
import { GroupAttendanceWidgetCard, RecentPaymentsWidgetCard } from '../components/DashboardWidgetCards';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const StaffDashboardScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const { user, role, activeBranchId, setActiveBranchId } = useAuthStore();
  const dashQuery = useDashboard(activeBranchId);
  const branchesQuery = useErpBranches();
  const invalidate = useInvalidateErp();
  const [sendingTg, setSendingTg] = useState(false);

  const isAccountant = role === 'accountant';

  if (dashQuery.isLoading) {
    return (
      <View style={[styles.screen, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader subtitle="KINDERGARTEN ERP" seamlessBottom />
        <LoadingSpinner message="Boshqaruv paneli yuklanmoqda..." />
      </View>
    );
  }
  if (dashQuery.isError) {
    return (
      <View style={[styles.screen, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader subtitle="KINDERGARTEN ERP" />
        <ErrorState message={extractApiError(dashQuery.error)} onRetry={() => dashQuery.refetch()} />
      </View>
    );
  }

  const data = dashQuery.data;
  const branches = branchesQuery.data || [];
  const fin = data?.financeSummary;
  const pendingCount = fin?.pendingReceiptsCount ?? 0;

  const monthlyRevText = fin
    ? formatCurrency(fin.monthlyRevenue || 0)
    : data?.kpis?.[3]?.value || '0 so‘m';

  const contextName =
    data?.hasBranches && data.branchName
      ? data.branchName
      : data?.organizationName || user?.tenantName || 'Bolajon ERP';

  const heroActions: HeroActionItem[] = isAccountant
    ? [
        {
          key: 'expenses',
          label: 'Xarajatlar',
          icon: <DollarSign size={15} color={c.primaryDark} />,
          onPress: () => router.push('/(staff)/finance?tab=expenses' as any),
          highlighted: true,
        },
        {
          key: 'payments',
          label: 'To‘lovlar',
          icon: <CreditCard size={15} color={c.textPrimary} />,
          onPress: () => router.push('/(staff)/finance' as any),
        },
        {
          key: 'warehouse',
          label: 'Ombor',
          icon: <Package size={15} color={c.textPrimary} />,
          onPress: () => router.push('/(staff)/warehouse' as any),
        },
      ]
    : [
        {
          key: 'admit',
          label: 'Bola qabuli',
          icon: <Plus size={16} color={c.primaryDark} strokeWidth={2.4} />,
          onPress: () => router.push('/(staff)/children?admit=1' as any),
          highlighted: true,
        },
        {
          key: 'attendance',
          label: 'Davomat belgilash',
          icon: <CalendarCheck size={15} color={c.textPrimary} />,
          onPress: () => router.push('/(staff)/attendance' as any),
        },
        {
          key: 'payments',
          label: 'To‘lovlar',
          icon: <CreditCard size={15} color={c.textPrimary} />,
          onPress: () => router.push('/(staff)/finance' as any),
        },
      ];

  const kpiItems: StripKpiItem[] = isAccountant && fin
    ? [
        {
          id: 'acc-rev',
          label: 'Oylik tushum',
          value: formatCurrency(fin.monthlyRevenue),
          icon: <Wallet size={15} color={c.primary} />,
          iconBg: c.primarySoft,
          valueColor: c.primaryDark,
        },
        {
          id: 'acc-pend',
          label: 'Kutilayotgan chek',
          value: `${fin.pendingReceiptsCount} ta`,
          icon: <Clock size={15} color={c.warningText} />,
          iconBg: c.warningBg,
          valueColor: fin.pendingReceiptsCount > 0 ? c.warningText : c.textPrimary,
        },
        {
          id: 'acc-exp',
          label: 'Xarajatlar',
          value: formatCurrency(fin.monthlyExpenses),
          icon: <TrendingDown size={15} color={c.infoText} />,
          iconBg: c.infoBg,
        },
        {
          id: 'acc-net',
          label: 'Sof qoldiq',
          value: formatCurrency(fin.netBalance),
          icon: <CheckCircle2 size={15} color={c.successText} />,
          iconBg: c.successBg,
          valueColor: fin.netBalance >= 0 ? c.successText : c.dangerText,
        },
      ]
    : [
        {
          id: 'dir-children',
          label: 'Bolalar',
          value: data?.kpis?.[0]?.value || '0',
          icon: <Users size={15} color={c.infoText} />,
          iconBg: c.infoBg,
        },
        {
          id: 'dir-att',
          label: 'Davomat',
          value: data?.kpis?.[1]?.value || '0%',
          icon: <CheckCircle2 size={15} color={c.primary} />,
          iconBg: c.primarySoft,
        },
        {
          id: 'dir-staff',
          label: 'Tarbiyachi',
          value: data?.kpis?.[2]?.value || '0',
          icon: <GraduationCap size={15} color="#4338CA" />,
          iconBg: '#E0E7FF',
        },
      ];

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
    <View style={[styles.screen, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader subtitle="KINDERGARTEN ERP" seamlessBottom />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={dashQuery.isRefetching}
            onRefresh={() => {
              dashQuery.refetch();
              branchesQuery.refetch();
            }}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <MobileTealHero
          title={`Xayrli kun, ${data?.greetingUser || user?.fullName || ''}`}
          subtitle={`${contextName} bugungi holati — ${data?.todayDate || ''}`}
          pillText={!isAccountant ? `Oylik tushum: ${monthlyRevText}` : undefined}
          actions={heroActions}
        >
          {role === 'director' && data?.hasBranches && branches.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.branchRow}>
              {branches.map((b) => {
                const active = (activeBranchId || branches[0]?.id) === b.id;
                return (
                  <TouchableOpacity
                    key={b.id}
                    onPress={() => {
                      setActiveBranchId(b.id);
                      invalidate();
                    }}
                    style={[
                      styles.branchPill,
                      active
                        ? { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }
                        : { backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.3)' },
                    ]}
                  >
                    <Building2 size={12} color={active ? c.primaryDark : '#FFFFFF'} />
                    <Text style={{ color: active ? c.primaryDark : '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                      {b.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}
        </MobileTealHero>

        <View style={styles.bodyPad}>
          {pendingCount > 0 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/(staff)/finance' as any)}
              style={[styles.pendingBanner, { backgroundColor: c.surface, borderColor: c.borderLight, borderLeftColor: c.warning }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.pendingTitle, { color: c.textPrimary }]}>
                  {pendingCount} ta tasdiqlanmagan chek kutilmoqda
                </Text>
                <Text style={[styles.pendingSub, { color: c.textSecondary }]}>
                  Ko‘rib chiqish va tasdiqlash uchun bosing
                </Text>
              </View>
              <View style={[styles.reviewPill, { backgroundColor: c.primary }]}>
                <Text style={styles.reviewText}>Tekshirish</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          <DashboardKpiStrip items={kpiItems} columns={isAccountant ? 2 : 3} />

          <GroupAttendanceWidgetCard rows={data?.groupAttendance || []} />

          <RecentPaymentsWidgetCard rows={data?.recentPayments || []} />

          {!isAccountant ? (
            <Button
              title="19:00 Direktor Svodkasini Telegramga yuborish"
              variant="secondary"
              icon={<Send size={15} color={c.primaryDark} />}
              loading={sendingTg}
              onPress={handleSendDirectorSummary}
              style={{ marginTop: 2 }}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  branchRow: { marginTop: 10 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    marginRight: 7,
  },
  bodyPad: { paddingHorizontal: 12 },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    marginBottom: 14,
  },
  pendingTitle: { fontSize: 13.5, fontWeight: '700' },
  pendingSub: { fontSize: 11.5, marginTop: 2 },
  reviewPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  reviewText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
});
