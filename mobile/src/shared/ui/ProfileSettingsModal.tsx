import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Camera, Trash2, Lock, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../theme/tokens';
import { useThemeColors } from '../theme/useThemeStore';
import { useAuthStore } from '../store/useAuthStore';
import { useServerConfig } from '../config/serverConfig';
import { authApi } from '../../features/auth/api';
import { extractApiError } from '../api/http';
import { pickImageAsDataUrl } from '../lib/imagePicker';
import { Avatar } from './Avatar';
import { Input } from './Input';
import { Button } from './Button';

interface ProfileSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({ visible, onClose }) => {
  const c = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const useMock = useServerConfig((s) => s.useMock);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (visible && user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
      setAvatarUrl(user.avatarUrl || null);
      setCurrentPassword('');
      setNewPassword('');
    }
  }, [visible, user]);

  const handlePickAvatar = async () => {
    const img = await pickImageAsDataUrl({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.45,
      maxDataUrlLength: 470000,
    });
    if (img) setAvatarUrl(img);
  };

  const handleSaveProfile = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      Alert.alert('Diqqat', 'Ism-familiyani kiriting');
      return;
    }
    setSavingProfile(true);
    try {
      if (useMock) {
        await updateUser({ fullName: fullName.trim(), phone: phone.trim(), email: email.trim() || null, avatarUrl });
      } else {
        await authApi.updateProfile({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() ? email.trim() : null,
          avatarUrl,
        });
      }
      Alert.alert('Saqlandi', 'Profil ma’lumotlari yangilandi.');
      onClose();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Diqqat', 'Joriy parol va kamida 6 belgili yangi parolni kiriting');
      return;
    }
    if (useMock) {
      Alert.alert('Demo', 'Offline rejimda parol o‘zgartirilmaydi.');
      return;
    }
    setSavingPass(true);
    try {
      const msg = await authApi.changePassword({ currentPassword, newPassword });
      Alert.alert('Tayyor', msg);
      setCurrentPassword('');
      setNewPassword('');
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.textPrimary }]}>Profil va Parol Sozlamalari</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.avatarSection}>
              <Avatar name={fullName || 'U'} avatarUrl={avatarUrl} size={74} />
              <View style={styles.avatarBtns}>
                <Button title="Rasm tanlash" size="sm" variant="outline" icon={<Camera size={14} color={c.primary} />} onPress={handlePickAvatar} />
                {avatarUrl && (
                  <Button title="O‘chirish" size="sm" variant="secondary" icon={<Trash2 size={14} color={c.danger} />} onPress={() => setAvatarUrl(null)} />
                )}
              </View>
            </View>

            <Input label="Ism-familiya" value={fullName} onChangeText={setFullName} />
            <Input label="Telefon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Input label="Email (ixtiyoriy)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            <Button title="Profilni saqlash" loading={savingProfile} onPress={handleSaveProfile} />

            <View style={[styles.divider, { backgroundColor: c.borderSubtle }]} />
            <View style={styles.passTitleRow}>
              <Lock size={15} color={c.primary} />
              <Text style={[styles.passTitle, { color: c.textPrimary }]}>Parolni almashtirish</Text>
            </View>
            <Input label="Joriy parol" value={currentPassword} onChangeText={setCurrentPassword} isPassword placeholder="••••••" />
            <Input label="Yangi parol" value={newPassword} onChangeText={setNewPassword} isPassword placeholder="Kamida 6 belgi" />
            <Button title="Parolni yangilash" variant="outline" loading={savingPass} onPress={handleChangePassword} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  title: { fontSize: typography.lg, fontWeight: '700' },
  avatarSection: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  avatarBtns: { flex: 1, flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  divider: { height: 1, marginVertical: spacing.lg },
  passTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  passTitle: { fontSize: typography.sm, fontWeight: '700' },
});
