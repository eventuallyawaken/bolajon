import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../api/coreApi';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

export const GroupFormModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [ageRange, setAgeRange] = useState('3-4 yosh');
  const [roomNumber, setRoomNumber] = useState('101');
  const [mainTeacher, setMainTeacher] = useState('');
  const [capacity, setCapacity] = useState('25');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setName('');
      setAgeRange('3-4 yosh');
      setRoomNumber('101');
      setMainTeacher('');
      setCapacity('25');
    }
  }, [visible]);

  const handleSave = async () => {
    if (!name.trim() || !mainTeacher.trim()) {
      Alert.alert('Diqqat', 'Guruh nomi va tarbiyachi ismini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await coreApi.createGroup({
        name: name.trim(),
        ageRange: ageRange.trim(),
        roomNumber: roomNumber.trim(),
        mainTeacher: mainTeacher.trim(),
        capacity: Number(capacity) || 25,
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Yangi guruh</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <Input label="Guruh nomi" value={name} onChangeText={setName} placeholder="Quyoshcha" />
          <Input label="Yosh toifasi" value={ageRange} onChangeText={setAgeRange} />
          <Input label="Xona raqami" value={roomNumber} onChangeText={setRoomNumber} />
          <Input label="Asosiy tarbiyachi" value={mainTeacher} onChangeText={setMainTeacher} />
          <Input label="Sig‘imi" value={capacity} onChangeText={setCapacity} keyboardType="numeric" />
          <Button title="Guruh qo‘shish" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

export const BranchFormModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [manager, setManager] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [capacity, setCapacity] = useState('120');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !address.trim()) {
      Alert.alert('Diqqat', 'Filial nomi va manzilini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await coreApi.createBranch({
        name: name.trim(),
        address: address.trim(),
        manager: manager.trim() || 'Filial rahbari',
        phone: phone.trim(),
        capacity: Number(capacity) || 100,
      });
      setName('');
      setAddress('');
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Yangi filial</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <Input label="Filial nomi" value={name} onChangeText={setName} placeholder="Yunusobod filiali" />
          <Input label="Manzili" value={address} onChangeText={setAddress} />
          <Input label="Rahbar" value={manager} onChangeText={setManager} />
          <Input label="Telefon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="Sig‘im" value={capacity} onChangeText={setCapacity} keyboardType="numeric" />
          <Button title="Filial qo‘shish" loading={saving} onPress={handleSave} />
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
});
