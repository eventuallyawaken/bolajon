import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { UserPlus, Camera, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { pickImageAsDataUrl } from '../../../shared/lib/imagePicker';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';
import type { CreatePickupInput } from '../types';

interface PickupAuthorizationModalProps {
  visible: boolean;
  childName: string;
  loading?: boolean;
  onSubmit: (input: CreatePickupInput) => Promise<void>;
  onClose: () => void;
}

export const PickupAuthorizationModal: React.FC<PickupAuthorizationModalProps> = ({
  visible,
  childName,
  loading,
  onSubmit,
  onClose,
}) => {
  const c = useThemeColors();
  const [personName, setPersonName] = useState('');
  const [relation, setRelation] = useState('Qarindoshi');
  const [phone, setPhone] = useState('+998 ');
  const [passportInfo, setPassportInfo] = useState('');
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedTime, setExpectedTime] = useState('17:30');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setPersonName('');
      setRelation('Qarindoshi');
      setPhone('+998 ');
      setPassportInfo('');
      setPickupDate(new Date().toISOString().slice(0, 10));
      setExpectedTime('17:30');
      setNotes('');
      setPhotoUrl(null);
    }
  }, [visible]);

  const handlePickPhoto = async () => {
    const img = await pickImageAsDataUrl({ allowsEditing: true, aspect: [1, 1], quality: 0.4, maxDataUrlLength: 900000 });
    if (img) setPhotoUrl(img);
  };

  const handleSave = async () => {
    if (!personName.trim() || !relation.trim() || phone.replace(/\D/g, '').length < 9) {
      Alert.alert('Diqqat', 'Olib ketuvchi ismi, qarindoshligi va telefonini kiriting.');
      return;
    }
    try {
      await onSubmit({
        personName: personName.trim(),
        relation: relation.trim(),
        phone: phone.trim(),
        passportInfo: passportInfo.trim(),
        photoUrl: photoUrl || '',
        pickupDate: pickupDate.trim(),
        expectedTime: expectedTime.trim(),
        notes: notes.trim(),
      });
      Alert.alert('Ruxsatnoma yaratildi', 'Tarbiyachi va qo‘riqchiga xabar yuborildi.');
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
              <UserPlus size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>Kim olib ketadi?</Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <Text style={[styles.sub, { color: c.textSecondary }]}>{childName}</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Input label="Olib ketuvchi F.I.Sh." value={personName} onChangeText={setPersonName} placeholder="Karimov Bahrom" />
            <Input label="Qarindoshlik" value={relation} onChangeText={setRelation} placeholder="Amakisi / Buvisi / Akasi" />
            <Input label="Telefon raqami" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Input label="Pasport / Guvohnoma (ixtiyoriy)" value={passportInfo} onChangeText={setPassportInfo} placeholder="AB 1234567" />
            <View style={styles.row2}>
              <View style={{ flex: 1 }}><Input label="Sana" value={pickupDate} onChangeText={setPickupDate} /></View>
              <View style={{ flex: 1 }}><Input label="Taxminiy vaqt" value={expectedTime} onChangeText={setExpectedTime} /></View>
            </View>
            <Input label="Izoh (ixtiyoriy)" value={notes} onChangeText={setNotes} placeholder="Qo‘shimcha eslatma" />

            <View style={styles.photoRow}>
              {photoUrl ? <Image source={{ uri: photoUrl }} style={styles.thumb} /> : null}
              <Button
                title={photoUrl ? 'Rasmni almashtirish' : 'Olib ketuvchi rasmini yuklash'}
                variant="outline"
                size="sm"
                icon={<Camera size={14} color={c.primary} />}
                onPress={handlePickPhoto}
                style={{ flex: 1 }}
              />
            </View>

            <Button title="Ruxsatnoma berish" loading={loading} onPress={handleSave} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.lg, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginBottom: spacing.md, marginTop: 4 },
  row2: { flexDirection: 'row', gap: spacing.sm },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  thumb: { width: 46, height: 46, borderRadius: radius.md },
});
