import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { opsApi } from '../api/opsApi';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

export const MedicalRecordModal: React.FC<{
  visible: boolean;
  childrenList: { id: string; fullName: string; groupName: string }[];
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, childrenList, onSaved, onClose }) => {
  const c = useThemeColors();
  const [childId, setChildId] = useState(childrenList[0]?.id || '');
  const [recordType, setRecordType] = useState<'checkup' | 'vaccination' | 'illness'>('checkup');
  const [description, setDescription] = useState('');
  const [absentFrom, setAbsentFrom] = useState('');
  const [absentTo, setAbsentTo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setChildId((prev) => prev || childrenList[0]?.id || '');
      setDescription('');
      setAbsentFrom('');
      setAbsentTo('');
    }
  }, [visible, childrenList]);

  const handleSave = async () => {
    if (!childId || !description.trim()) {
      Alert.alert('Diqqat', 'Bolani va tibbiy xulosani kiriting.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.createMedicalRecord({
        childId,
        recordType,
        description: description.trim(),
        ...(recordType === 'illness' && absentFrom ? { absentFrom } : {}),
        ...(recordType === 'illness' && absentTo ? { absentTo } : {}),
      });
      onSaved();
      onClose();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.textPrimary }]}>Tibbiy yozuv qo‘shish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
            {childrenList.slice(0, 20).map((ch) => (
              <TouchableOpacity key={ch.id} onPress={() => setChildId(ch.id)} style={[styles.chip, { marginRight: 6, backgroundColor: childId === ch.id ? c.primarySoft : c.subtle, borderColor: childId === ch.id ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: childId === ch.id ? c.primaryDark : c.textSecondary }}>{ch.fullName}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.chipRow}>
            {[
              { id: 'checkup', label: 'Ko‘rik' },
              { id: 'vaccination', label: 'Emlash' },
              { id: 'illness', label: 'Kasallik (Sababli)' },
            ].map((t) => (
              <TouchableOpacity key={t.id} onPress={() => setRecordType(t.id as any)} style={[styles.chip, { backgroundColor: recordType === t.id ? c.primarySoft : c.subtle, borderColor: recordType === t.id ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: recordType === t.id ? c.primaryDark : c.textSecondary }}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input label="Tavsif / Tashxis" value={description} onChangeText={setDescription} placeholder="Ko‘rik natijasi..." />
          {recordType === 'illness' && (
            <View style={styles.row2}>
              <View style={{ flex: 1 }}><Input label="Boshlanish (YYYY-MM-DD)" value={absentFrom} onChangeText={setAbsentFrom} placeholder="2026-12-01" /></View>
              <View style={{ flex: 1 }}><Input label="Tugash (YYYY-MM-DD)" value={absentTo} onChangeText={setAbsentTo} placeholder="2026-12-05" /></View>
            </View>
          )}
          <Button title="Saqlash" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: typography.lg, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
  row2: { flexDirection: 'row', gap: spacing.sm },
});
