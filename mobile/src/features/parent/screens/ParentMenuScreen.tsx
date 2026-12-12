import React, { useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { Utensils } from 'lucide-react-native';
import { spacing } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import {
  useParentChildren,
  useParentMenu,
  useUpdatePreferencesMutation,
} from '../hooks/useParentQueries';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { AllergyBanner } from '../components/AllergyBanner';
import { MealCard } from '../components/MealCard';
import { FoodPreferencesModal } from '../components/FoodPreferencesModal';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';
import { EmptyState } from '../../../shared/ui/EmptyState';

export const ParentMenuScreen: React.FC = () => {
  const c = useThemeColors();
  const { activeChildId, setActiveChildId } = useAuthStore();
  const [prefsOpen, setPrefsOpen] = useState(false);

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  const menuQuery = useParentMenu(selectedChild?.id);
  const updatePrefsMut = useUpdatePreferencesMutation(selectedChild?.id);
  const meals = menuQuery.data || [];

  if (menuQuery.isLoading) {
    return (
      <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader variant="parent" subtitle="KUNLIK MENYU" />
        <LoadingSpinner message="Kunlik taomnoma yuklanmoqda..." />
      </View>
    );
  }
  if (menuQuery.isError) {
    return (
      <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
        <MobileBrandHeader variant="parent" subtitle="KUNLIK MENYU" />
        <ErrorState message={extractApiError(menuQuery.error)} onRetry={() => menuQuery.refetch()} />
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader variant="parent" subtitle="KUNLIK MENYU" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={menuQuery.isRefetching} onRefresh={() => { void menuQuery.refetch(); }} colors={[c.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >

        <ChildSelectorPill
          childrenList={childrenList}
          selectedChildId={selectedChild?.id || ''}
          onSelectChild={setActiveChildId}
        />

        {selectedChild && (
          <AllergyBanner
            allergies={selectedChild.allergies}
            dislikedFoods={selectedChild.dislikedFoods}
            foodNote={selectedChild.foodNote}
            onEdit={() => setPrefsOpen(true)}
          />
        )}

        {meals.length === 0 ? (
          <EmptyState
            icon={<Utensils size={28} color={c.textMuted} />}
            title="Menyu hali kiritilmagan"
            message="Bugungi taomnoma bog‘cha ma’muriyati tomonidan shakllantirilmoqda."
          />
        ) : (
          meals.map((meal) => (
            <MealCard
              key={meal.id}
              meal={meal}
              childAllergies={selectedChild?.allergies || []}
              childDislikedFoods={selectedChild?.dislikedFoods || []}
            />
          ))
        )}
      </ScrollView>

      {selectedChild && (
        <FoodPreferencesModal
          visible={prefsOpen}
          childName={selectedChild.fullName}
          allergies={selectedChild.allergies}
          dislikedFoods={selectedChild.dislikedFoods}
          foodNote={selectedChild.foodNote}
          loading={updatePrefsMut.isPending}
          onSave={async (input) => { await updatePrefsMut.mutateAsync(input); }}
          onClose={() => setPrefsOpen(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
});
