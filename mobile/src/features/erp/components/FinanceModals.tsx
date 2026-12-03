import React, { useState } from 'react';
import { View, Text, Modal, Image, TouchableOpacity, Alert, ScrollView, StyleSheet } from 'react-native';
import { X, CheckCircle2, XCircle } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import { opsApi } from '../api/opsApi';
import type { ErpChild, ErpPaymentItem } from '../types';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

export const ReceiptReviewModal: React.FC<{
  payment: ErpPaymentItem | null;
  onUpdated: () => void;
  onClose: () => void;
}> = ({ payment, onUpdated, onClose }) => {
  const c = useThemeColors();
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  if (!payment) return null;

  const act = async (approve: boolean) => {
    if (!approve && !reason.trim()) {
      Alert.alert('Sabab', 'Rad etish sababini kiriting.');
      return;
    }
    setLoading(true);
    try {
      if (approve) await opsApi.approvePayment(payment.id);
      else await opsApi.rejectPayment(payment.id, reason.trim());
      onUpdated();
      onClose();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={Boolean(payment)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.textPrimary }]}>To‘lov chekini tekshirish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView>
            <Text style={[styles.meta, { color: c.textPrimary }]}>{payment.childName} • {formatCurrency(payment.amount)}</Text>
            <Text style={[styles.sub, { color: c.textSecondary }]}>{payment.month} • {payment.receiptNumber}</Text>
            {payment.receiptImageUrl ? (
              <Image source={{ uri: payment.receiptImageUrl }} style={styles.img} />
            ) : null}
            {payment.status === 'pending' && (
              <>
                <Input label="Rad etilsa sabab" value={reason} onChangeText={setReason} placeholder="Masalan: Chek summasi to‘liq emas" />
                <View style={styles.row2}>
                  <Button title="Rad etish" variant="danger" size="sm" icon={<XCircle size={14} color="#FFF" />} loading={loading} onPress={() => act(false)} style={{ flex: 1 }} />
                  <Button title="Tasdiqlash" size="sm" icon={<CheckCircle2 size={14} color="#FFF" />} loading={loading} onPress={() => act(true)} style={{ flex: 1 }} />
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const CreateCardModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [cardType, setCardType] = useState('humo');
  const [bankName, setBankName] = useState('Kapitalbank');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!bankName.trim() || cardNumber.replace(/\D/g, '').length < 16 || !cardHolder.trim()) {
      Alert.alert('Diqqat', '16 xonali karta raqami, bank va egasini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.createCard({ cardType, bankName: bankName.trim(), cardNumber: cardNumber.trim(), cardHolder: cardHolder.trim() });
      setCardNumber('');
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Bank kartasi qo‘shish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.chipRow}>
            {['humo', 'uzcard', 'visa', 'mastercard'].map((t) => (
              <TouchableOpacity key={t} onPress={() => setCardType(t)} style={[styles.chip, { backgroundColor: cardType === t ? c.primarySoft : c.subtle, borderColor: cardType === t ? c.primary : c.borderLight }]}>
                <Text style={{ color: cardType === t ? c.primaryDark : c.textSecondary, fontWeight: '700', fontSize: 12 }}>{t.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Bank nomi" value={bankName} onChangeText={setBankName} />
          <Input label="Karta raqami (16 raqam)" value={cardNumber} onChangeText={setCardNumber} keyboardType="numeric" placeholder="9860 1234 5678 9012" />
          <Input label="Karta egasi" value={cardHolder} onChangeText={setCardHolder} placeholder="BOLAJON ZIYO MCHJ" />
          <Button title="Kartani saqlash" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

export const CreateExpenseModal: React.FC<{
  visible: boolean;
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, onSaved, onClose }) => {
  const c = useThemeColors();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Oziq-ovqat va oshxona');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !Number(amount) || !recipient.trim()) {
      Alert.alert('Diqqat', 'Xarajat nomi, summa va qabul qiluvchini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.createExpense({ title: title.trim(), category, amount: Number(amount), recipient: recipient.trim(), paymentMethod: 'Naqd pul' });
      setTitle('');
      setAmount('');
      setRecipient('');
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Yangi xarajat</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.chipRow}>
            {['Oziq-ovqat va oshxona', 'Xodimlar maoshi', 'Kommunal to‘lovlar', 'Xo‘jalik va gigiyena'].map((cat) => (
              <TouchableOpacity key={cat} onPress={() => setCategory(cat)} style={[styles.chip, { backgroundColor: category === cat ? c.primarySoft : c.subtle, borderColor: category === cat ? c.primary : c.borderLight }]}>
                <Text style={{ color: category === cat ? c.primaryDark : c.textSecondary, fontWeight: '700', fontSize: 11 }}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Xarajat nomi" value={title} onChangeText={setTitle} placeholder="Go‘sht va sabzavot xaridi" />
          <Input label="Summa (so‘m)" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          <Input label="Kimga / Do‘kon" value={recipient} onChangeText={setRecipient} />
          <Button title="Saqlash" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

export const CreatePaymentModal: React.FC<{
  visible: boolean;
  childrenList: ErpChild[];
  onSaved: () => void;
  onClose: () => void;
}> = ({ visible, childrenList, onSaved, onClose }) => {
  const c = useThemeColors();
  const [childId, setChildId] = useState(childrenList[0]?.id || '');
  const [amount, setAmount] = useState('1800000');
  const [method, setMethod] = useState('Naqd kassa');
  const [saving, setSaving] = useState(false);

  const selected = childrenList.find((x) => x.id === childId) || childrenList[0];

  const handleSave = async () => {
    if (!selected || !Number(amount)) {
      Alert.alert('Diqqat', 'Bola va to‘g‘ri summani tanlang.');
      return;
    }
    setSaving(true);
    try {
      await opsApi.createPayment({
        childId: selected.id,
        childName: selected.fullName,
        groupName: selected.groupName,
        amount: Number(amount),
        month: new Date().toISOString().slice(0, 7),
        method,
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
            <Text style={[styles.title, { color: c.textPrimary }]}>Naqd / Kassa to‘lov kiritish</Text>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
            {childrenList.slice(0, 15).map((ch) => (
              <TouchableOpacity key={ch.id} onPress={() => setChildId(ch.id)} style={[styles.chip, { marginRight: 6, backgroundColor: selected?.id === ch.id ? c.primarySoft : c.subtle, borderColor: selected?.id === ch.id ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: selected?.id === ch.id ? c.primaryDark : c.textSecondary }}>{ch.fullName}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={styles.chipRow}>
            {['Naqd kassa', 'Payme', 'Click', 'Bank o‘tkazmasi'].map((m) => (
              <TouchableOpacity key={m} onPress={() => setMethod(m)} style={[styles.chip, { backgroundColor: method === m ? c.primarySoft : c.subtle, borderColor: method === m ? c.primary : c.borderLight }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: method === m ? c.primaryDark : c.textSecondary }}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Summa" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          <Button title="To‘lovni qayd etish" loading={saving} onPress={handleSave} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: spacing.lg },
  sheet: { maxHeight: '88%', borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: typography.lg, fontWeight: '700' },
  meta: { fontSize: typography.base, fontWeight: '800' },
  sub: { fontSize: typography.xs, marginBottom: spacing.md },
  img: { width: '100%', height: 220, resizeMode: 'contain', borderRadius: radius.md, marginBottom: spacing.md },
  row2: { flexDirection: 'row', gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1 },
});
