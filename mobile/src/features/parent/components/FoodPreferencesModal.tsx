import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { UtensilsCrossed, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';
import type { UpdateFoodPreferencesInput } from '../types';

interface FoodPreferencesModalProps {
  visible: boolean;
  childName: string;
  allergies: string[];
  dislikedFoods: string[];
  foodNote: string;
  loading?: boolean;
  onSave: (input: UpdateFoodPreferencesInput) => Promise<void>;
  onClose: () => void;
}

export const FoodPreferencesModal: React.FC<FoodPreferencesModalProps> = ({
  visible,
  childName,
  allergies,
  dislikedFoods,
  foodNote,
  loading,
  onSave,
  onClose,
}) => {
  const c = useThemeColors();
  const [allergiesText, setAllergiesText] = useState('');
  const [dislikedText, setDislikedText] = useState('');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (visible) {
      setAllergiesText(allergies.join(', '));
      setDislikedText(dislikedFoods.join(', '));
      setNoteText(foodNote || '');
    }
  }, [visible, allergies, dislikedFoods, foodNote]);

  const handleSave = async () => {
    try {
      await onSave({
        allergies: allergiesText.trim(),
        dislikedFoods: dislikedText.trim(),
        foodNote: noteText.trim(),
      });
      Alert.alert('Saqlandi', 'Ovqatlanish va allergiya afzalliklari yangilandi.');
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
              <UtensilsCrossed size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>Ovqatlanish Afzalliklari</Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <Text style={[styles.sub, { color: c.textSecondary }]}>
            {childName} — tarbiyachi va oshpazga ko‘rinadi
          </Text>

          <Input
            label="Allergiyalar (vergul bilan)"
            value={allergiesText}
            onChangeText={setAllergiesText}
            placeholder="Masalan: Asal, Sut, Yeryong‘oq"
          />
          <Input
            label="Yoqtirmaydigan ovqatlari (vergul bilan)"
            value={dislikedText}
            onChangeText={setDislikedText}
            placeholder="Masalan: Piyoz, Baliq, Qovoq"
          />
          <Input
            label="Oshpaz va tarbiyachi uchun eslatma"
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Masalan: Iliq choy ichadi, shirinlik kamroq"
          />

          <Button title="Saqlash" loading={loading} onPress={handleSave} />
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
});
