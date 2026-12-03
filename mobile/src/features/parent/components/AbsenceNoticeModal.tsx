import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { CalendarX2, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

interface AbsenceNoticeModalProps {
  visible: boolean;
  childName: string;
  loading?: boolean;
  onSubmit: (date: string, reason: string) => Promise<void>;
  onClose: () => void;
}

export const AbsenceNoticeModal: React.FC<AbsenceNoticeModalProps> = ({
  visible,
  childName,
  loading,
  onSubmit,
  onClose,
}) => {
  const c = useThemeColors();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (visible) {
      setDate(new Date().toISOString().slice(0, 10));
      setReason('');
    }
  }, [visible]);

  const handleSave = async () => {
    if (!date.trim() || !reason.trim()) {
      Alert.alert('Diqqat', 'Sana va kelmaslik sababini kiriting.');
      return;
    }
    try {
      await onSubmit(date.trim(), reason.trim());
      Alert.alert('Yuborildi', 'Kelmaslik haqidagi xabar bog‘chaga yetkazildi.');
      onClose();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <CalendarX2 size={18} color={c.warning} />
              <Text style={[styles.title, { color: c.textPrimary }]}>Kelmaslik xabari</Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <Text style={[styles.sub, { color: c.textSecondary }]}>{childName}</Text>

          <Input label="Sana (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-03" />
          <Input
            label="Sababi"
            value={reason}
            onChangeText={setReason}
            placeholder="Masalan: Shamollash, oilaviy safar"
          />

          <View style={styles.presets}>
            {['Kasal (shifokor ko‘rigi)', 'Oilaviy sabab', 'Dam olish'].map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setReason(p)}
                style={[styles.chip, { backgroundColor: c.subtle, borderColor: c.borderLight }]}
              >
                <Text style={[styles.chipText, { color: c.textSecondary }]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button title="Xabarni yuborish" loading={loading} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.lg, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginBottom: spacing.md, marginTop: 4 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '600' },
});
