import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Bell, CalendarX2, UserPlus } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import {
  useParentChildren,
  useChildOverview,
  useChildPickups,
  useAbsenceNoticeMutation,
  useCreatePickupMutation,
  useCancelPickupMutation,
} from '../hooks/useParentQueries';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { TodayStatusCard } from '../components/TodayStatusCard';
import { ParentPickupsCard } from '../components/ParentPickupsCard';
import { AbsenceNoticeModal } from '../components/AbsenceNoticeModal';
import { PickupAuthorizationModal } from '../components/PickupAuthorizationModal';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const ParentHomeScreen: React.FC = () => {
  const c = useThemeColors();
  const { activeChildId, setActiveChildId } = useAuthStore();
  const [absenceOpen, setAbsenceOpen] = useState(false);
  const [pickupOpen, setPickupOpen] = useState(false);

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  useEffect(() => {
    if (selectedChild && !activeChildId) setActiveChildId(selectedChild.id);
  }, [selectedChild, activeChildId, setActiveChildId]);

  const overviewQuery = useChildOverview(selectedChild?.id);
  const pickupsQuery = useChildPickups(selectedChild?.id);
  const absenceMut = useAbsenceNoticeMutation(selectedChild?.id);
  const createPickupMut = useCreatePickupMutation(selectedChild?.id);
  const cancelPickupMut = useCancelPickupMutation(selectedChild?.id);

  if (childrenQuery.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Farzand ma’lumotlari yuklanmoqda..." />
      </SafeAreaView>
    );
  }
  if (childrenQuery.isError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <ErrorState message={extractApiError(childrenQuery.error)} onRetry={() => childrenQuery.refetch()} />
      </SafeAreaView>
    );
  }

  const overview = overviewQuery.data;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching || pickupsQuery.isRefetching}
            onRefresh={() => {
              childrenQuery.refetch();
              overviewQuery.refetch();
              pickupsQuery.refetch();
            }}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Ota-ona kabineti"
          subtitle={selectedChild ? `${selectedChild.fullName} — ${selectedChild.groupName}` : 'Farzandingiz holati'}
          rightAction={<NotificationBellButton />}
        />

        <ChildSelectorPill
          childrenList={childrenList}
          selectedChildId={selectedChild?.id || ''}
          onSelectChild={setActiveChildId}
        />

        <TodayStatusCard attendance={overview?.todayAttendance || null} />

        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            onPress={() => setAbsenceOpen(true)}
            style={[styles.quickBtn, { backgroundColor: c.warningBg, borderColor: c.warning }]}
          >
            <CalendarX2 size={18} color={c.warningText} />
            <Text style={[styles.quickBtnText, { color: c.warningText }]}>Kelmaslik xabari</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setPickupOpen(true)}
            style={[styles.quickBtn, { backgroundColor: c.primarySoft, borderColor: c.primaryBorder }]}
          >
            <UserPlus size={18} color={c.primaryDark} />
            <Text style={[styles.quickBtnText, { color: c.primaryDark }]}>Kim olib ketadi?</Text>
          </TouchableOpacity>
        </View>

        {overview?.monthStats && (
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.cardHeader}>
              <Calendar size={17} color={c.primary} />
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Shu oydagi davomat</Text>
            </View>
            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: c.successBg }]}>
                <Text style={[styles.statValue, { color: c.successText }]}>{overview.monthStats.presentDays}</Text>
                <Text style={[styles.statLabel, { color: c.textSecondary }]}>Keldi</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: c.warningBg }]}>
                <Text style={[styles.statValue, { color: c.warningText }]}>{overview.monthStats.lateDays}</Text>
                <Text style={[styles.statLabel, { color: c.textSecondary }]}>Kechikdi</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: c.dangerBg }]}>
                <Text style={[styles.statValue, { color: c.dangerText }]}>{overview.monthStats.absentDays}</Text>
                <Text style={[styles.statLabel, { color: c.textSecondary }]}>Kelmadi</Text>
              </View>
            </View>
          </View>
        )}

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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  quickActionsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  quickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: radius.lg, borderWidth: 1 },
  quickBtnText: { fontSize: typography.xs, fontWeight: '700' },
  card: { borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, marginBottom: spacing.md },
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
