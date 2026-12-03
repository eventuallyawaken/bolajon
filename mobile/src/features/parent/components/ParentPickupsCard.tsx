import React from 'react';
import { View, Text, Image, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { ShieldCheck, Trash2, Phone, Clock } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { Badge } from '../../../shared/ui/Badge';
import type { PickupAuthorizationRecord } from '../types';

interface ParentPickupsCardProps {
  items: PickupAuthorizationRecord[];
  onAdd: () => void;
  onCancel: (id: string) => void;
}

export const ParentPickupsCard: React.FC<ParentPickupsCardProps> = ({ items, onAdd, onCancel }) => {
  const c = useThemeColors();

  const confirmCancel = (item: PickupAuthorizationRecord) => {
    Alert.alert('Bekor qilish', `${item.personName} uchun olib ketish ruxsatini bekor qilasizmi?`, [
      { text: 'Yo‘q', style: 'cancel' },
      { text: 'Bekor qilish', style: 'destructive', onPress: () => onCancel(item.id) },
    ]);
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <ShieldCheck size={17} color={c.primary} />
          <Text style={[styles.title, { color: c.textPrimary }]}>Kim olib ketadi?</Text>
        </View>
        <TouchableOpacity onPress={onAdd} style={[styles.addBtn, { backgroundColor: c.primarySoft }]}>
          <Text style={[styles.addText, { color: c.primaryDark }]}>+ Ruxsat berish</Text>
        </TouchableOpacity>
      </View>

      {items.length === 0 ? (
        <Text style={[styles.empty, { color: c.textMuted }]}>
          Bugun boshqa qarindoshga ruxsatnoma berilmagan
        </Text>
      ) : (
        items.slice(0, 4).map((p) => (
          <View key={p.id} style={[styles.row, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}>
            {p.photoUrl ? <Image source={{ uri: p.photoUrl }} style={styles.photo} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: c.textPrimary }]}>
                {p.personName} ({p.relation})
              </Text>
              <View style={styles.metaRow}>
                <Phone size={11} color={c.textMuted} />
                <Text style={[styles.meta, { color: c.textSecondary }]}>{p.phone}</Text>
                <Clock size={11} color={c.textMuted} />
                <Text style={[styles.meta, { color: c.textSecondary }]}>
                  {p.pickupDate} {p.expectedTime}
                </Text>
              </View>
            </View>
            <View style={styles.rightCol}>
              <Badge
                label={p.status === 'picked_up' ? 'Topshirildi' : p.status === 'cancelled' ? 'Bekor' : 'Faol'}
                variant={p.status === 'picked_up' ? 'success' : p.status === 'cancelled' ? 'default' : 'info'}
              />
              {p.status === 'active' && (
                <TouchableOpacity onPress={() => confirmCancel(p)} style={styles.delBtn}>
                  <Trash2 size={14} color={c.danger} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  addBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.md },
  addText: { fontSize: 12, fontWeight: '700' },
  empty: { fontSize: typography.xs, fontStyle: 'italic' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginTop: spacing.xs },
  photo: { width: 40, height: 40, borderRadius: 20 },
  name: { fontSize: typography.xs, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, flexWrap: 'wrap' },
  meta: { fontSize: 11 },
  rightCol: { alignItems: 'flex-end', gap: 6 },
  delBtn: { padding: 4 },
});
