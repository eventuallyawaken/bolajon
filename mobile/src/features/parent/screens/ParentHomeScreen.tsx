import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  UserPlus,
  CalendarX2,
  Video,
  CalendarCheck,
  Wallet,
  CreditCard,
  Thermometer,
  Calendar,
  Bell,
} from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import {
  useParentChildren,
  useChildOverview,
  useChildPayments,
  useChildPickups,
  useAbsenceNoticeMutation,
  useCreatePickupMutation,
  useCancelPickupMutation,
} from '../hooks/useParentQueries';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { MobileTealHero, type HeroActionItem } from '../../../shared/ui/MobileTealHero';
import { DashboardKpiStrip, type StripKpiItem } from '../../erp/components/DashboardKpiStrip';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { TodayStatusCard } from '../components/TodayStatusCard';
import { ParentPickupsCard } from '../components/ParentPickupsCard';
import { AbsenceNoticeModal } from '../components/AbsenceNoticeModal';
import { PickupAuthorizationModal } from '../components/PickupAuthorizationModal';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const ParentHomeScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const { user, activeChildId, setActiveChildId } = useAuthStore();
  const [absenceOpen, setAbsenceOpen] = useState(false);
  const [pickupOpen, setPickupOpen] = useState(false);

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  useEffect(() => {
    if (selectedChild && !activeChildId) setActiveChildId(selectedChild.id);
  }, [selectedChild, activeChildId, setActiveChildId]);

  const overviewQuery = useChildOverview(selectedChild?.id);
  const paymentsQuery = useChildPayments(selectedChild?.id);
  const pickupsQuery = useChildPickups(selectedChild?.id);
  const absenceMut = useAbsenceNoticeMutation(selectedChild?.id);
  const createPickupMut = useCreatePickupMutation(selectedChild?.id);
  const cancelPickupMut = useCancelPickupMutation(selectedChild?.id);

  if (childrenQuery.isLoading) {
    return (
      <View style={[styles.screen, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader variant="parent" subtitle="OTA-ONA KABINETI" seamlessBottom />
        <LoadingSpinner message="Farzand ma’lumotlari yuklanmoqda..." />
      </View>
    );
  }
  if (childrenQuery.isError) {
    return (
      <View style={[styles.screen, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader variant="parent" subtitle="OTA-ONA KABINETI" />
        <ErrorState message={extractApiError(childrenQuery.error)} onRetry={() => childrenQuery.refetch()} />
      </View>
    );
  }

  const overview = overviewQuery.data;
  const stats = overview?.monthStats;
  const today = overview?.todayAttendance || null;
  const attendancePct =
    stats && stats.totalDays > 0
      ? Math.round(((stats.presentDays + stats.lateDays) / stats.totalDays) * 100)
      : 0;
  const debtAmount = paymentsQuery.data?.balanceOverview?.debtAmount ?? 0;

  const heroActions: HeroActionItem[] = [
    {
      key: 'pickup',
      label: 'Kim olib ketadi?',
      icon: <UserPlus size={15} color={c.primaryDark} />,
      onPress: () => setPickupOpen(true),
      highlighted: true,
    },
    {
      key: 'absence',
      label: 'Kelmaslik xabari',
      icon: <CalendarX2 size={15} color={c.textPrimary} />,
      onPress: () => setAbsenceOpen(true),
    },
    {
      key: 'cameras',
      label: 'Kameralar',
      icon: <Video size={15} color={c.textPrimary} />,
      onPress: () => router.push('/(parent)/cameras' as any),
    },
  ];

  const kpiItems: StripKpiItem[] = [
    {
      id: 'att-rate',
      label: 'Oylik davomat',
      value: `${attendancePct}%`,
      icon: <CalendarCheck size={15} color={c.primary} />,
      iconBg: c.primarySoft,
    },
    {
      id: 'fee',
      label: 'Oylik to‘lov',
      value: formatCurrency(selectedChild?.monthlyFee || 0),
      icon: <Wallet size={15} color={c.infoText} />,
      iconBg: c.infoBg,
    },
    {
      id: 'debt',
      label: 'Qarzdorlik',
      value: debtAmount > 0 ? formatCurrency(debtAmount) : 'Qarzsiz',
      icon: <CreditCard size={15} color={debtAmount > 0 ? c.dangerText : c.successText} />,
      iconBg: debtAmount > 0 ? c.dangerBg : c.successBg,
      valueColor: debtAmount > 0 ? c.dangerText : c.successText,
    },
    {
      id: 'temp',
      label: 'Harorat',
      value: today ? `${today.temperature.toFixed(1)}°C` : '—',
      icon: <Thermometer size={15} color={c.warningText} />,
      iconBg: c.warningBg,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader variant="parent" subtitle="OTA-ONA KABINETI" seamlessBottom />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching || pickupsQuery.isRefetching}
            onRefresh={() => {
              childrenQuery.refetch();
              overviewQuery.refetch();
              paymentsQuery.refetch();
              pickupsQuery.refetch();
            }}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <MobileTealHero
          title={`Xayrli kun, ${user?.fullName || 'Ota-ona'}`}
          subtitle={
            selectedChild
              ? `${selectedChild.fullName} • ${selectedChild.groupName} • ${selectedChild.branchName}`
              : 'Farzandingiz holati'
          }
          actions={heroActions}
        />

        <View style={styles.bodyPad}>
          <ChildSelectorPill
            childrenList={childrenList}
            selectedChildId={selectedChild?.id || ''}
            onSelectChild={setActiveChildId}
          />

          <DashboardKpiStrip items={kpiItems} columns={2} />

          <TodayStatusCard attendance={today} />

          {stats ? (
            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <View style={styles.cardHeader}>
                <Calendar size={17} color={c.primary} />
                <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Shu oydagi davomat</Text>
              </View>
              <View style={styles.statsGrid}>
                <View style={[styles.statBox, { backgroundColor: c.successBg }]}>
                  <Text style={[styles.statValue, { color: c.successText }]}>{stats.presentDays}</Text>
                  <Text style={[styles.statLabel, { color: c.textSecondary }]}>Keldi</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: c.warningBg }]}>
                  <Text style={[styles.statValue, { color: c.warningText }]}>{stats.lateDays}</Text>
                  <Text style={[styles.statLabel, { color: c.textSecondary }]}>Kechikdi</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: c.dangerBg }]}>
                  <Text style={[styles.statValue, { color: c.dangerText }]}>{stats.absentDays}</Text>
                  <Text style={[styles.statLabel, { color: c.textSecondary }]}>Kelmadi</Text>
                </View>
              </View>
            </View>
          ) : null}

          <ParentPickupsCard
            items={pickupsQuery.data || []}
            onAdd={() => setPickupOpen(true)}
            onCancel={(id) => cancelPickupMut.mutate(id)}
          />

          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.cardHeader}>
              <Bell size={17} color={c.info} />
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>So‘nggi xabarnoma</Text>
            </View>
            {overview?.latestNotification ? (
              <View style={[styles.noticeBox, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}>
                <Text style={[styles.noticeTitle, { color: c.textPrimary }]}>{overview.latestNotification.title}</Text>
                <Text style={[styles.noticeMsg, { color: c.textSecondary }]}>{overview.latestNotification.message}</Text>
              </View>
            ) : (
              <Text style={[styles.emptyNotice, { color: c.textMuted }]}>Hozircha yangi xabarnomalar yo‘q</Text>
            )}
          </View>
        </View>
      </ScrollView>

      <AbsenceNoticeModal
        visible={absenceOpen}
        childName={selectedChild?.fullName || ''}
        loading={absenceMut.isPending}
        onSubmit={async (date, reason) => { await absenceMut.mutateAsync({ date, reason }); }}
        onClose={() => setAbsenceOpen(false)}
      />

      <PickupAuthorizationModal
        visible={pickupOpen}
        childName={selectedChild?.fullName || ''}
        loading={createPickupMut.isPending}
        onSubmit={async (input) => { await createPickupMut.mutateAsync(input); }}
        onClose={() => setPickupOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  bodyPad: { paddingHorizontal: 12 },
  card: { borderRadius: 18, padding: spacing.md, borderWidth: 1, marginBottom: 14 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', gap: spacing.sm },
  statBox: { flex: 1, borderRadius: radius.lg, paddingVertical: 12, alignItems: 'center' },
  statValue: { fontSize: typography.xl, fontWeight: '800' },
  statLabel: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  noticeBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  noticeTitle: { fontSize: typography.sm, fontWeight: '700' },
  noticeMsg: { fontSize: typography.xs, lineHeight: 18, marginTop: 4 },
  emptyNotice: { fontSize: typography.xs, fontStyle: 'italic' },
});
