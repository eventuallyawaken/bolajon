import React from 'react';
import { ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useErpPickups, useConfirmPickupMutation } from '../hooks/useErpQueries';
import { PickupsListCard } from '../components/PickupsListCard';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';

export const GuardPickupsScreen: React.FC = () => {
  const c = useThemeColors();
  const date = new Date().toISOString().slice(0, 10);
  const pickupsQ = useErpPickups(date);
  const confirmMut = useConfirmPickupMutation();

  if (pickupsQ.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Ruxsatnomalar yuklanmoqda..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={pickupsQ.isRefetching} onRefresh={() => { void pickupsQ.refetch(); }} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Darvoza: Olib ketish"
          subtitle={`Bugun (${date}) faol ishonchli shaxslar`}
          rightAction={<NotificationBellButton />}
        />

        <PickupsListCard
          items={pickupsQ.data || []}
          confirmingId={confirmMut.isPending ? String(confirmMut.variables || '') : null}
          onConfirm={async (id) => {
            await confirmMut.mutateAsync(id);
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
});
