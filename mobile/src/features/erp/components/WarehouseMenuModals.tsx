import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { opsApi } from '../api/opsApi';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

export const StockFormModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Go‘sht va sut');
  const [quantity, setQuantity] = useState('10');
  const [unit, setUnit] = useState('kg');
  const [minThreshold, setMinThreshold] = useState('5');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Diqqat', 'Mahsulot nomini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.addStockItem({
        name: name.trim(),
        category,
        quantity: Number(quantity) || 0,
        unit,
        minThreshold: Number(minThreshold) || 2,
      });
      setName('');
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Omborga mahsulot qo‘shish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.chipRow}>
            {['Go‘sht va sut', 'Don va un', 'Sabzavot va meva', 'Yog‘ va ziravor'].map((cat) => (
              <TouchableOpacity key={cat} onPress={() => setCategory(cat)} style={[styles.chip, { backgroundColor: category === cat ? c.primarySoft : c.subtle, borderColor: category === cat ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: category === cat ? c.primaryDark : c.textSecondary }}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Mahsulot nomi" value={name} onChangeText={setName} placeholder="Mol go‘shti" />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Input label="Miqdori" value={quantity} onChangeText={setQuantity} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><Input label="Minimal chegara" value={minThreshold} onChangeText={setMinThreshold} keyboardType="numeric" /></View>
          </View>
          <View style={styles.chipRow}>
            {['kg', 'litr', 'dona', 'qadoq'].map((u) => (
              <TouchableOpacity key={u} onPress={() => setUnit(u)} style={[styles.chip, { backgroundColor: unit === u ? c.primarySoft : c.subtle, borderColor: unit === u ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: unit === u ? c.primaryDark : c.textSecondary }}>{u}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Button title="Saqlash" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

export const MenuFormModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [mealType, setMealType] = useState('Tushlik');
  const [dishName, setDishName] = useState('');
  const [description, setDescription] = useState('');
  const [calories, setCalories] = useState('350 kkal');
  const [time, setTime] = useState('12:30');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!dishName.trim()) {
      Alert.alert('Diqqat', 'Taom nomini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.addMenuItem({
        mealType,
        dishName: dishName.trim(),
        description: description.trim() || dishName.trim(),
        calories: calories.trim(),
        time: time.trim(),
        ingredients: [],
      });
      setDishName('');
      setDescription('');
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Taom qo‘shish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.chipRow}>
            {['Nonushta', 'Ikkinchi nonushta', 'Tushlik', 'Kechki ovqat'].map((mt) => (
              <TouchableOpacity key={mt} onPress={() => setMealType(mt)} style={[styles.chip, { backgroundColor: mealType === mt ? c.primarySoft : c.subtle, borderColor: mealType === mt ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: mealType === mt ? c.primaryDark : c.textSecondary }}>{mt}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Taom nomi" value={dishName} onChangeText={setDishName} placeholder="Sabzavotli sho‘rva" />
          <Input label="Tarkibi / Tavsif" value={description} onChangeText={setDescription} placeholder="Kartoshka, sabzi, go‘sht..." />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}><Input label="Kaloriya" value={calories} onChangeText={setCalories} /></View>
            <View style={{ flex: 1 }}><Input label="Vaqt" value={time} onChangeText={setTime} /></View>
          </View>
          <Button title="Menyuga qo‘shish" loading={saving} onPress={handleSave} />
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
  row2: { flexDirection: 'row', gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
});
