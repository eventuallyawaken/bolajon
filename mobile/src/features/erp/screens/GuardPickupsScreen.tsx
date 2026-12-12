import React from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { spacing } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useErpPickups, useConfirmPickupMutation } from '../hooks/useErpQueries';
import { PickupsListCard } from '../components/PickupsListCard';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';

export const GuardPickupsScreen: React.FC = () => {
  const c = useThemeColors();
  const date = new Date().toISOString().slice(0, 10);
  const pickupsQ = useErpPickups(date);
  const confirmMut = useConfirmPickupMutation();

  if (pickupsQ.isLoading) {
    return (
      <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader subtitle="DARVOZA NAZORATI" />
        <LoadingSpinner message="Ruxsatnomalar yuklanmoqda..." />
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader subtitle="DARVOZA NAZORATI" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={pickupsQ.isRefetching} onRefresh={() => { void pickupsQ.refetch(); }} colors={[c.primary]} />}
      >

        <PickupsListCard
          items={pickupsQ.data || []}
          confirmingId={confirmMut.isPending ? String(confirmMut.variables || '') : null}
          onConfirm={async (id) => {
            await confirmMut.mutateAsync(id);
          }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
});
