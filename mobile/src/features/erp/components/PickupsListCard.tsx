import React from 'react';
import { View, Text, Image, Alert, StyleSheet } from 'react-native';
import { ShieldCheck, Phone, Clock, CheckCircle2 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import type { StaffPickupItem } from '../types';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';

interface PickupsListCardProps {
  items: StaffPickupItem[];
  onConfirm: (id: string) => Promise<void>;
  confirmingId?: string | null;
}

export const PickupsListCard: React.FC<PickupsListCardProps> = ({
  items,
  onConfirm,
  confirmingId,
}) => {
  const c = useThemeColors();

  const handleConfirm = (p: StaffPickupItem) => {
    Alert.alert(
      'Topshirishni tasdiqlash',
      `${p.childName} ni ${p.personName} (${p.relation}) ga topshirilganini tasdiqlaysizmi?`,
      [
        { text: 'Bekor', style: 'cancel' },
        {
          text: 'Tasdiqlash',
          onPress: async () => {
            try {
              await onConfirm(p.id);
            } catch (e) {
              Alert.alert('Xatolik', extractApiError(e));
            }
          },
        },
      ]
    );
  };

  if (items.length === 0) {
    return (
      <View style={[styles.emptyBox, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
        <ShieldCheck size={28} color={c.textMuted} />
        <Text style={[styles.emptyText, { color: c.textMuted }]}>
          Bugun ota-onalar tomonidan olib ketish ruxsatnomalari kiritilmagan
        </Text>
      </View>
    );
  }

  return (
    <View>
      {items.map((p) => (
        <View key={p.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.topRow}>
            {p.photoUrl ? (
              <Image source={{ uri: p.photoUrl }} style={styles.photo} />
            ) : (
              <View style={[styles.placeholderPhoto, { backgroundColor: c.primarySoft }]}>
                <ShieldCheck size={20} color={c.primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.childName, { color: c.textPrimary }]}>
                {p.childName} ({p.groupName})
              </Text>
              <Text style={[styles.personName, { color: c.primaryDark }]}>
                Olib ketuvchi: {p.personName} • {p.relation}
              </Text>
              <View style={styles.metaRow}>
                <Phone size={11} color={c.textMuted} />
                <Text style={[styles.meta, { color: c.textSecondary }]}>{p.phone}</Text>
                {p.passportInfo ? (
                  <Text style={[styles.meta, { color: c.textSecondary }]}>• {p.passportInfo}</Text>
                ) : null}
              </View>
              <View style={styles.metaRow}>
                <Clock size={11} color={c.textMuted} />
                <Text style={[styles.meta, { color: c.textMuted }]}>
                  {p.pickupDate} {p.expectedTime}
                </Text>
              </View>
            </View>
            <Badge
              label={p.status === 'picked_up' ? 'Topshirildi' : p.status === 'cancelled' ? 'Bekor' : 'Kutilmoqda'}
              variant={p.status === 'picked_up' ? 'success' : p.status === 'cancelled' ? 'default' : 'warning'}
            />
          </View>

          {p.status === 'active' && (
            <Button
              title="Topshirildi deb tasdiqlash"
              size="sm"
              loading={confirmingId === p.id}
              icon={<CheckCircle2 size={14} color="#FFF" />}
              onPress={() => handleConfirm(p)}
              style={{ marginTop: spacing.sm }}
            />
          )}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  emptyBox: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  emptyText: { fontSize: typography.xs, textAlign: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  photo: { width: 52, height: 52, borderRadius: radius.md },
  placeholderPhoto: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  childName: { fontSize: typography.sm, fontWeight: '700' },
  personName: { fontSize: typography.xs, fontWeight: '700', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, flexWrap: 'wrap' },
  meta: { fontSize: 11 },
});
