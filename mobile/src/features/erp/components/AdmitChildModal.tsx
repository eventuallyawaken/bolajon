import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { UserPlus, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../api/coreApi';
import type { ErpGroup } from '../types';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

interface AdmitChildModalProps {
  visible: boolean;
  groups: ErpGroup[];
  onCreated: () => void;
  onClose: () => void;
}

export const AdmitChildModal: React.FC<AdmitChildModalProps> = ({
  visible,
  groups,
  onCreated,
  onClose,
}) => {
  const c = useThemeColors();
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('2022-05-10');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [groupId, setGroupId] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('1800000');
  const [allergies, setAllergies] = useState('');
  const [dislikedFoods, setDislikedFoods] = useState('');
  const [foodNote, setFoodNote] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+998 ');
  const [parentUsername, setParentUsername] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setFullName('');
      setBirthDate('2022-05-10');
      setGender('male');
      setGroupId(groups[0]?.id || '');
      setMonthlyFee('1800000');
      setAllergies('');
      setDislikedFoods('');
      setFoodNote('');
      setParentName('');
      setParentPhone('+998 ');
      setParentUsername('');
      setParentPassword('');
    }
  }, [visible, groups]);

  const handleSave = async () => {
    if (!fullName.trim() || !parentName.trim() || parentPhone.replace(/\D/g, '').length < 9) {
      Alert.alert('Diqqat', 'Bola ismi, ota-ona ismi va telefon raqamini to‘liq kiriting.');
      return;
    }
    if (!parentUsername.trim() || parentPassword.trim().length < 6) {
      Alert.alert('Login va parol', 'Ota-ona uchun login (kamida 3 belgi) va parol (kamida 6 belgi) kiriting.');
      return;
    }
    setSaving(true);
    try {
      await coreApi.createChild({
        fullName: fullName.trim(),
        birthDate: birthDate.trim() || '2022-01-01',
        gender,
        groupId: groupId || groups[0]?.id || '',
        monthlyFee: Number(monthlyFee) || 1800000,
        allergies: allergies.trim(),
        dislikedFoods: dislikedFoods.trim(),
        foodNote: foodNote.trim(),
        parentName: parentName.trim(),
        parentPhone: parentPhone.trim(),
        parentUsername: parentUsername.trim().toLowerCase(),
        parentPassword: parentPassword.trim(),
      });
      Alert.alert('Qabul qilindi', 'Bola va ota-ona kabineti muvaffaqiyatli yaratildi.');
      onCreated();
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
            <View style={styles.titleRow}>
              <UserPlus size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>Yangi bola qabuli</Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Input label="Bola F.I.Sh." value={fullName} onChangeText={setFullName} placeholder="Aliyev Amir" />
            <View style={styles.row2}>
              <View style={{ flex: 1 }}><Input label="Tug‘ilgan sana" value={birthDate} onChangeText={setBirthDate} /></View>
              <View style={{ flex: 1 }}><Input label="Oylik to‘lov" value={monthlyFee} onChangeText={setMonthlyFee} keyboardType="numeric" /></View>
            </View>

            <View style={styles.chipRow}>
              {(['male', 'female'] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setGender(g)}
                  style={[styles.chip, { backgroundColor: gender === g ? c.primarySoft : c.subtle, borderColor: gender === g ? c.primary : c.borderLight }]}
                >
                  <Text style={{ color: gender === g ? c.primaryDark : c.textSecondary, fontWeight: '700', fontSize: 12 }}>
                    {g === 'male' ? 'O‘g‘il bola' : 'Qiz bola'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: c.textSecondary }]}>Guruh:</Text>
            <View style={styles.chipRow}>
              {groups.map((grp) => (
                <TouchableOpacity
                  key={grp.id}
                  onPress={() => setGroupId(grp.id)}
                  style={[styles.chip, { backgroundColor: groupId === grp.id ? c.primarySoft : c.subtle, borderColor: groupId === grp.id ? c.primary : c.borderLight }]}
                >
                  <Text style={{ color: groupId === grp.id ? c.primaryDark : c.textSecondary, fontWeight: '700', fontSize: 12 }}>
                    {grp.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input label="Allergiyalar (ixtiyoriy)" value={allergies} onChangeText={setAllergies} placeholder="Asal, Sut" />
            <Input label="Yoqtirmaydigan ovqatlari" value={dislikedFoods} onChangeText={setDislikedFoods} placeholder="Piyoz, Baliq" />
            <Input label="Ovqat eslatmasi" value={foodNote} onChangeText={setFoodNote} placeholder="Iliq choy" />

            <Input label="Ota-ona F.I.Sh." value={parentName} onChangeText={setParentName} placeholder="Aliyev Jamshid" />
            <Input label="Ota-ona telefoni" value={parentPhone} onChangeText={setParentPhone} keyboardType="phone-pad" />
            <Input label="Ota-ona Login (username)" value={parentUsername} onChangeText={setParentUsername} autoCapitalize="none" placeholder="jamshid_ota" />
            <Input label="Ota-ona Parol" value={parentPassword} onChangeText={setParentPassword} isPassword placeholder="Kamida 6 belgi" />

            <Button title="Saqlash va qabul qilish" loading={saving} onPress={handleSave} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.lg, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: spacing.sm },
  label: { fontSize: typography.xs, fontWeight: '700', marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
});
