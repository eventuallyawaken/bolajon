import React from 'react';
import { View, Text, Modal, Image, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { CheckCircle2, Clock, XCircle, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { formatCurrency } from '../../../shared/lib/formatters';
import type { ParentPaymentItem } from '../types';

interface ReceiptModalProps {
  visible: boolean;
  payment: ParentPaymentItem | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ visible, payment, onClose }) => {
  const c = useThemeColors();
  if (!payment) return null;

  const isPaid = payment.status === 'paid';
  const isRejected = payment.status === 'rejected';
  const StatusIcon = isPaid ? CheckCircle2 : isRejected ? XCircle : Clock;
  const iconColor = isPaid ? c.success : isRejected ? c.danger : c.warning;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheetContainer, { backgroundColor: c.surface }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <StatusIcon size={22} color={iconColor} />
              <Text style={[styles.headerTitle, { color: c.textPrimary }]}>
                To‘lov Kvitansiyasi
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={c.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={[styles.amountBox, { backgroundColor: c.subtle, borderColor: c.borderLight }]}>
              <Text style={[styles.amountLabel, { color: c.textSecondary }]}>Summa</Text>
              <Text style={[styles.amountValue, { color: c.primary }]}>
                {formatCurrency(payment.amount)}
              </Text>
              <Text style={[styles.receiptId, { color: c.textMuted }]}>
                Chek №: {payment.receiptNumber}
              </Text>
              {Number(payment.deductionAmount || 0) > 0 && (
                <Text style={[styles.deductionText, { color: c.successText }]}>
                  Kasal kun ({payment.excusedDaysCount} kun) chegirildi: -{formatCurrency(payment.deductionAmount || 0)}
                </Text>
              )}
            </View>

            <View style={[styles.detailsCard, { borderColor: c.borderLight }]}>
              <Row label="Tarbiyalanuvchi" val={payment.childName} c={c} />
              <Row label="To‘lovchi" val={payment.payerName || 'Ota-ona'} c={c} />
              <Row label="Davr" val={payment.month} c={c} />
              <Row label="Usul" val={payment.method} c={c} />
              <Row label="Sana" val={payment.date} c={c} />
              <Row
                label="Holati"
                val={isPaid ? 'To‘langan' : isRejected ? 'Rad etilgan' : 'Kutilmoqda'}
                c={c}
                highlight={iconColor}
                last={!payment.rejectionReason}
              />
              {payment.rejectionReason && (
                <Row label="Rad etish sababi" val={payment.rejectionReason} c={c} highlight={c.dangerText} last />
              )}
            </View>

            {payment.receiptImageUrl ? (
              <Image source={{ uri: payment.receiptImageUrl }} style={styles.receiptImg} />
            ) : null}

            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: c.primary }]}
              onPress={onClose}
            >
              <Text style={styles.doneBtnText}>Yopish</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const Row = ({
  label,
  val,
  c,
  highlight,
  last,
}: {
  label: string;
  val: string;
  c: ReturnType<typeof useThemeColors>;
  highlight?: string;
  last?: boolean;
}) => (
  <View style={[styles.detailRow, { borderBottomColor: c.borderSubtle, borderBottomWidth: last ? 0 : 1 }]}>
    <Text style={[styles.detailLabel, { color: c.textSecondary }]}>{label}:</Text>
    <Text style={[styles.detailValue, { color: highlight || c.textPrimary }]}>{val}</Text>
  </View>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheetContainer: { maxHeight: '88%', borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: typography.lg, fontWeight: '700' },
  closeBtn: { padding: 4 },
  amountBox: { alignItems: 'center', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.md },
  amountLabel: { fontSize: typography.xs },
  amountValue: { fontSize: typography.xxl, fontWeight: '800', marginTop: 4 },
  receiptId: { fontSize: 11, marginTop: 4 },
  deductionText: { fontSize: 11, fontWeight: '700', marginTop: 6 },
  detailsCard: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, gap: 8 },
  detailLabel: { fontSize: typography.xs, fontWeight: '600' },
  detailValue: { fontSize: typography.xs, fontWeight: '700', flex: 1, textAlign: 'right' },
  receiptImg: { width: '100%', height: 180, borderRadius: radius.md, resizeMode: 'contain', marginBottom: spacing.md },
  doneBtn: { paddingVertical: 14, borderRadius: radius.lg, alignItems: 'center' },
  doneBtnText: { color: '#FFF', fontSize: typography.base, fontWeight: '700' },
});
