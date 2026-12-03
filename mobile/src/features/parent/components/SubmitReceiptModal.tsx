import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { Receipt, Upload, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { pickImageAsDataUrl } from '../../../shared/lib/imagePicker';
import { formatCurrency } from '../../../shared/lib/formatters';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';
import type { ParentPaymentCard, SubmitReceiptInput } from '../types';

interface SubmitReceiptModalProps {
  visible: boolean;
  cards: ParentPaymentCard[];
  defaultAmount: number;
  loading?: boolean;
  onSubmit: (input: SubmitReceiptInput) => Promise<void>;
  onClose: () => void;
}

export const SubmitReceiptModal: React.FC<SubmitReceiptModalProps> = ({
  visible,
  cards,
  defaultAmount,
  loading,
  onSubmit,
  onClose,
}) => {
  const c = useThemeColors();
  const [selectedCardId, setSelectedCardId] = useState('');
  const [amount, setAmount] = useState('');
  const [periodStart, setPeriodStart] = useState(new Date().toISOString().slice(0, 8) + '01');
  const [periodEnd, setPeriodEnd] = useState(new Date().toISOString().slice(0, 8) + '28');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setSelectedCardId(cards[0]?.id || '');
      setAmount(String(defaultAmount || 1800000));
      setReceiptImage(null);
    }
  }, [visible, cards, defaultAmount]);

  const handlePickReceipt = async () => {
    const img = await pickImageAsDataUrl({ allowsEditing: false, quality: 0.45, maxDataUrlLength: 1200000 });
    if (img) setReceiptImage(img);
  };

  const handleSend = async () => {
    if (!selectedCardId) {
      Alert.alert('Karta kerak', 'Hisobchi tomonidan faol bank kartasi qo‘shilmagan.');
      return;
    }
    if (!receiptImage) {
      Alert.alert('Chek rasmi', 'Iltimos, to‘lov cheki skrinshotini yuklang.');
      return;
    }
    const parsedAmount = Number(amount.replace(/\s+/g, ''));
    if (!parsedAmount || parsedAmount <= 0) {
      Alert.alert('Summa', 'To‘g‘ri to‘lov summasini kiriting.');
      return;
    }
    try {
      await onSubmit({
        paymentCardId: selectedCardId,
        amount: parsedAmount,
        periodStart,
        periodEnd,
        month: periodStart.slice(0, 7),
        receiptImage,
      });
      Alert.alert('Yuborildi', 'To‘lov chekingiz hisobchi tekshiruviga yuborildi.');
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
              <Receipt size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>To‘lov chekini yuborish</Text>
            </View>
            <TouchableOpacity onPress={onClose}><X size={20} color={c.textSecondary} /></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: c.textSecondary }]}>Karta tanlang:</Text>
            {cards.map((card) => {
              const active = card.id === selectedCardId;
              return (
                <TouchableOpacity
                  key={card.id}
                  onPress={() => setSelectedCardId(card.id)}
                  style={[
                    styles.cardItem,
                    {
                      backgroundColor: active ? c.primarySoft : c.subtle,
                      borderColor: active ? c.primary : c.borderLight,
                    },
                  ]}
                >
                  <Text style={[styles.cardBank, { color: c.textPrimary }]}>
                    {card.bankName} ({card.cardType.toUpperCase()})
                  </Text>
                  <Text style={[styles.cardNum, { color: c.textSecondary }]}>{card.cardNumber}</Text>
                </TouchableOpacity>
              );
            })}

            <Input
              label={`Summa (tavsiya: ${formatCurrency(defaultAmount)})`}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            <View style={styles.row2}>
              <View style={{ flex: 1 }}><Input label="Davr boshlanishi" value={periodStart} onChangeText={setPeriodStart} /></View>
              <View style={{ flex: 1 }}><Input label="Davr tugashi" value={periodEnd} onChangeText={setPeriodEnd} /></View>
            </View>

            <Button
              title={receiptImage ? 'Boshqa chek tanlash' : 'Galereyadan chek rasmini tanlash'}
              variant="outline"
              size="sm"
              icon={<Upload size={14} color={c.primary} />}
              onPress={handlePickReceipt}
              style={{ marginBottom: spacing.md }}
            />
            {receiptImage ? <Image source={{ uri: receiptImage }} style={styles.preview} /> : null}

            <Button title="Chekni yuborish" loading={loading} onPress={handleSend} />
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
  cardItem: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.xs },
  cardBank: { fontSize: typography.xs, fontWeight: '700' },
  cardNum: { fontSize: typography.sm, fontWeight: '600', marginTop: 2 },
  row2: { flexDirection: 'row', gap: spacing.sm },
  preview: { width: '100%', height: 150, borderRadius: radius.md, marginBottom: spacing.md, resizeMode: 'contain' },
});
