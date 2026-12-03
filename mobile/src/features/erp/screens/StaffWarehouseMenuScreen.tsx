import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Utensils, Package, Plus, Trash2, AlertTriangle } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { opsApi } from '../api/opsApi';
import {
  useErpMenu,
  useErpWarehouse,
  useErpChildren,
  useInvalidateErp,
} from '../hooks/useErpQueries';
import { MenuFormModal, StockFormModal } from '../components/WarehouseMenuModals';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';

export const StaffWarehouseMenuScreen: React.FC = () => {
  const c = useThemeColors();
  const { role, activeBranchId } = useAuthStore();
  const canEdit = role === 'director' || role === 'accountant' || role === 'chef';
  const canSeeStock = role === 'director' || role === 'accountant' || role === 'chef';

  const [tab, setTab] = useState<'menu' | 'stock'>('menu');
  const [menuModal, setMenuModal] = useState(false);
  const [stockModal, setStockModal] = useState(false);

  const menuQ = useErpMenu();
  const stockQ = useErpWarehouse();
  const childrenQ = useErpChildren(activeBranchId);
  const invalidate = useInvalidateErp();

  const restrictedChildren = (childrenQ.data || []).filter(
    (ch) => ch.allergies || ch.dislikedFoods || ch.foodNote
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={menuQ.isRefetching} onRefresh={invalidate} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Menyu va Ombor"
          subtitle="Kunlik taomnoma va oziq-ovqat zaxirasi"
          rightAction={<NotificationBellButton />}
        />

        {canSeeStock && (
          <View style={styles.tabRow}>
            <TouchableOpacity
              onPress={() => setTab('menu')}
              style={[styles.tabBtn, { backgroundColor: tab === 'menu' ? c.primary : c.surface, borderColor: tab === 'menu' ? c.primary : c.borderLight }]}
            >
              <Utensils size={14} color={tab === 'menu' ? '#FFF' : c.textPrimary} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: tab === 'menu' ? '#FFF' : c.textPrimary }}>Kunlik menyu</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab('stock')}
              style={[styles.tabBtn, { backgroundColor: tab === 'stock' ? c.primary : c.surface, borderColor: tab === 'stock' ? c.primary : c.borderLight }]}
            >
              <Package size={14} color={tab === 'stock' ? '#FFF' : c.textPrimary} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: tab === 'stock' ? '#FFF' : c.textPrimary }}>Ombor zaxirasi</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'menu' && (
          <>
            {canEdit && (
              <Button title="+ Taom qo‘shish" icon={<Plus size={15} color="#FFF" />} onPress={() => setMenuModal(true)} style={{ marginBottom: spacing.md }} />
            )}
            {(menuQ.data || []).map((m) => (
              <View key={m.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.type, { color: c.primary }]}>{m.mealType} • {m.time}</Text>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{m.dishName}</Text>
                    <Text style={[styles.sub, { color: c.textSecondary }]}>{m.description}</Text>
                  </View>
                  {canEdit && (
                    <TouchableOpacity onPress={async () => { await opsApi.deleteMenuItem(m.id); invalidate(); }}>
                      <Trash2 size={16} color={c.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}

            {restrictedChildren.length > 0 && (
              <View style={[styles.alertCard, { backgroundColor: c.warningBg, borderColor: c.warning }]}>
                <View style={styles.rowCenter}>
                  <AlertTriangle size={16} color={c.warningText} />
                  <Text style={[styles.alertTitle, { color: c.warningText }]}>
                    Allergiya va ovqat cheklovlari ({restrictedChildren.length} bola)
                  </Text>
                </View>
                {restrictedChildren.slice(0, 10).map((ch) => (
                  <Text key={ch.id} style={[styles.alertLine, { color: c.textPrimary }]}>
                    • {ch.fullName} ({ch.groupName}): {ch.allergies ? `Allergiya: ${ch.allergies}. ` : ''}
                    {ch.dislikedFoods ? `Yoqtirmaydi: ${ch.dislikedFoods}. ` : ''}
                    {ch.foodNote || ''}
                  </Text>
                ))}
              </View>
            )}
          </>
        )}

        {tab === 'stock' && canSeeStock && (
          <>
            <Button title="+ Mahsulot qo‘shish" icon={<Plus size={15} color="#FFF" />} onPress={() => setStockModal(true)} style={{ marginBottom: spacing.md }} />
            {(stockQ.data || []).map((s) => (
              <View key={s.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{s.name}</Text>
                    <Text style={[styles.sub, { color: c.textSecondary }]}>{s.category} • {s.quantity} {s.unit}</Text>
                  </View>
                  <Badge
                    label={s.status === 'enough' ? 'Yetarli' : s.status === 'low' ? 'Kam' : 'Tugagan'}
                    variant={s.status === 'enough' ? 'success' : s.status === 'low' ? 'warning' : 'danger'}
                  />
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <MenuFormModal visible={menuModal} onSaved={invalidate} onClose={() => setMenuModal(false)} />
      <StockFormModal visible={stockModal} onSaved={invalidate} onClose={() => setStockModal(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  tabRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  type: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 2 },
  alertCard: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginTop: spacing.sm },
  alertTitle: { fontSize: typography.xs, fontWeight: '800' },
  alertLine: { fontSize: 11, marginTop: 4, lineHeight: 16 },
});
