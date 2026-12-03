import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { UserCog, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../api/coreApi';
import type { StaffMemberItem } from '../types';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

const STAFF_ROLES = [
  'Tarbiyachi',
  'Yordamchi tarbiyachi',
  'Hamshira',
  'Bosh oshpaz',
  'Bosh hisobchi',
  'Qo‘riqchi / Qorovul',
  'Direktor',
];

interface StaffFormModalProps {
  visible: boolean;
  editing: StaffMemberItem | null;
  onSaved: () => void;
  onClose: () => void;
}

export const StaffFormModal: React.FC<StaffFormModalProps> = ({
  visible,
  editing,
  onSaved,
  onClose,
}) => {
  const c = useThemeColors();
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Tarbiyachi');
  const [phone, setPhone] = useState('+998 ');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [groupAssigned, setGroupAssigned] = useState('');
  const [salary, setSalary] = useState('3500000');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (editing) {
        setFullName(editing.fullName);
        setRole(editing.role || 'Tarbiyachi');
        setPhone(editing.phone || '+998 ');
        setUsername(editing.username || '');
        setPassword('');
        setGroupAssigned(editing.groupAssigned || '');
        setSalary(String(editing.salary || 3500000));
      } else {
        setFullName('');
        setRole('Tarbiyachi');
        setPhone('+998 ');
        setUsername('');
        setPassword('');
        setGroupAssigned('');
        setSalary('3500000');
      }
    }
  }, [visible, editing]);

  const handleSave = async () => {
    if (!fullName.trim() || phone.replace(/\D/g, '').length < 9 || !username.trim()) {
      Alert.alert('Diqqat', 'Ism, telefon va login (username) ni kiriting.');
      return;
    }
    if (!editing && password.trim().length < 6) {
      Alert.alert('Parol', 'Yangi xodim uchun kamida 6 belgili parol kiriting.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await coreApi.updateStaff(editing.id, {
          fullName: fullName.trim(),
          role,
          phone: phone.trim(),
          username: username.trim().toLowerCase(),
          ...(password.trim() ? { password: password.trim() } : {}),
          groupAssigned: groupAssigned.trim(),
          salary: Number(salary) || 0,
        });
      } else {
        await coreApi.createStaff({
          fullName: fullName.trim(),
          role,
          phone: phone.trim(),
          username: username.trim().toLowerCase(),
          password: password.trim(),
          groupAssigned: groupAssigned.trim(),
          salary: Number(salary) || 0,
        });
      }
      Alert.alert('Saqlandi', editing ? 'Xodim ma’lumotlari yangilandi.' : 'Yangi xodim qo‘shildi.');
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
            <View style={styles.titleRow}>
              <UserCog size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>
                {editing ? 'Xodimni tahrirlash' : 'Yangi xodim qo‘shish'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: c.textSecondary }]}>Lavozimi:</Text>
            <View style={styles.chipRow}>
              {STAFF_ROLES.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setRole(r)}
                  style={[styles.chip, { backgroundColor: role === r ? c.primarySoft : c.subtle, borderColor: role === r ? c.primary : c.borderLight }]}
                >
                  <Text style={{ color: role === r ? c.primaryDark : c.textSecondary, fontWeight: '700', fontSize: 12 }}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input label="F.I.Sh." value={fullName} onChangeText={setFullName} placeholder="Karimov Rustam" />
            <Input label="Telefon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Input label="Login (tizimga kirish uchun)" value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="rustam_oshpaz" />
            <Input
              label={editing ? 'Yangi parol (o‘zgartirish shart bo‘lmasa bo‘sh qoldiring)' : 'Parol'}
              value={password}
              onChangeText={setPassword}
              isPassword
              placeholder="Kamida 6 belgi"
            />
            <Input label="Biriktirilgan guruh (ixtiyoriy)" value={groupAssigned} onChangeText={setGroupAssigned} placeholder="Kichkintoylar" />
            <Input label="Oylik maosh (so‘m)" value={salary} onChangeText={setSalary} keyboardType="numeric" />

            <Button title={editing ? 'Yangilash' : 'Xodimni yaratish'} loading={saving} onPress={handleSave} />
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
  label: { fontSize: typography.xs, fontWeight: '700', marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
});
