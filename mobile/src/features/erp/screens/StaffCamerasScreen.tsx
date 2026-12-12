import React, { useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { CamerasManagerSection } from '../../cameras/components/CamerasManagerSection';

export const StaffCamerasScreen: React.FC = () => {
  const c = useThemeColors();
  const [refreshNonce, setRefreshNonce] = useState(0);

  return (
    <View style={[styles.screen, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader subtitle="JONLI KAMERALAR" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => setRefreshNonce((n) => n + 1)}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <CamerasManagerSection refreshSignal={refreshNonce} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 28 },
});
