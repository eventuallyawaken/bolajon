import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Wallet, CreditCard, Copy, Receipt, Upload, Info } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import {
  useParentChildren,
  useChildPayments,
  useParentPaymentCards,
  useSubmitReceiptMutation,
} from '../hooks/useParentQueries';
import type { ParentPaymentItem } from '../types';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { ReceiptModal } from '../components/ReceiptModal';
import { SubmitReceiptModal } from '../components/SubmitReceiptModal';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const ParentPaymentsScreen: React.FC = () => {
  const c = useThemeColors();
  const { activeChildId, setActiveChildId } = useAuthStore();
  const [selectedReceipt, setSelectedReceipt] = useState<ParentPaymentItem | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  const paymentsQuery = useChildPayments(selectedChild?.id);
  const cardsQuery = useParentPaymentCards(selectedChild?.id);
  const submitMut = useSubmitReceiptMutation(selectedChild?.id);

  if (paymentsQuery.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="To‘lov ma’lumotlari yuklanmoqda..." />
      </SafeAreaView>
    );
  }
  if (paymentsQuery.isError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <ErrorState message={extractApiError(paymentsQuery.error)} onRetry={() => paymentsQuery.refetch()} />
      </SafeAreaView>
    );
  }

  const data = paymentsQuery.data;
  const overview = data?.balanceOverview;
  const sick = overview?.sickDaySummary;
  const cards = cardsQuery.data || [];

  const copyCard = async (cardNumber: string) => {
    await Clipboard.setStringAsync(cardNumber.replace(/\s+/g, ''));
    Alert.alert('Nusxalandi', `Karta raqami (${cardNumber}) nusxalandi.`);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={paymentsQuery.isRefetching}
            onRefresh={() => {
              paymentsQuery.refetch();
              cardsQuery.refetch();
            }}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="To‘lovlar va hisob"
          subtitle={selectedChild?.fullName || 'Oylik to‘lovlar'}
          rightAction={<NotificationBellButton />}
        />

        <ChildSelectorPill childrenList={childrenList} selectedChildId={selectedChild?.id || ''} onSelectChild={setActiveChildId} />

        {overview && (
          <View style={[styles.balanceCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.rowBetween}>
              <View style={styles.rowCenter}>
                <Wallet size={18} color={c.primary} />
                <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Oylik balans</Text>
              </View>
              <Button
                title="Chek yuklash"
                size="sm"
                icon={<Upload size={14} color="#FFF" />}
                onPress={() => setSubmitModalOpen(true)}
              />
            </View>

            <View style={styles.kpiRow}>
              <View style={[styles.kpiBox, { backgroundColor: c.subtle }]}>
                <Text style={[styles.kpiLabel, { color: c.textSecondary }]}>Oylik tarif</Text>
                <Text style={[styles.kpiVal, { color: c.textPrimary }]}>{formatCurrency(overview.monthlyFee)}</Text>
              </View>
              <View style={[styles.kpiBox, { backgroundColor: overview.debtAmount > 0 ? c.dangerBg : c.successBg }]}>
                <Text style={[styles.kpiLabel, { color: overview.debtAmount > 0 ? c.dangerText : c.successText }]}>Qarz / To‘lanadi</Text>
                <Text style={[styles.kpiVal, { color: overview.debtAmount > 0 ? c.dangerText : c.successText }]}>
                  {formatCurrency(overview.debtAmount)}
                </Text>
              </View>
            </View>

            {sick && sick.sickDayDeductionEnabled && sick.excusedDaysCount > 0 && (
              <View style={[styles.sickBox, { backgroundColor: c.infoBg, borderColor: c.info }]}>
                <Info size={15} color={c.info} />
                <Text style={[styles.sickText, { color: c.infoText }]}>
                  Kasal kunlar ({sick.excusedDaysCount} kun × {formatCurrency(sick.deductionPerDay)}):{' '}
                  -{formatCurrency(sick.deductionAmount)} chegirma
                </Text>
              </View>
            )}
          </View>
        )}

        {cards.length > 0 && (
          <View style={[styles.balanceCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.rowCenter}>
              <CreditCard size={17} color={c.primary} />
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>To‘lov uchun faol bank kartalari</Text>
            </View>
            {cards.map((card) => (
              <TouchableOpacity
                key={card.id}
                onPress={() => copyCard(card.cardNumber)}
                style={[styles.bankCard, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bankName, { color: c.textSecondary }]}>
                    {card.bankName} ({card.cardType.toUpperCase()}) • {card.cardHolder}
                  </Text>
                  <Text style={[styles.cardNumber, { color: c.textPrimary }]}>{card.cardNumber}</Text>
                </View>
                <Copy size={16} color={c.primary} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: c.textPrimary }]}>To‘lovlar tarixi</Text>
        {(data?.payments || []).map((p) => {
          const isPaid = p.status === 'paid';
          const isRejected = p.status === 'rejected';
          const isOverdue = p.status === 'overdue';
          return (
            <TouchableOpacity
              key={p.id}
              onPress={() => setSelectedReceipt(p)}
              style={[styles.payRow, { backgroundColor: c.surface, borderColor: c.borderLight }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.payMonth, { color: c.textPrimary }]}>
                  {p.month} • {formatCurrency(p.amount)}
                </Text>
                <Text style={[styles.payMeta, { color: c.textSecondary }]}>
                  {p.date} • {p.method} • {p.receiptNumber}
                </Text>
                {p.rejectionReason ? (
                  <Text style={[styles.rejectReason, { color: c.dangerText }]}>Rad sababi: {p.rejectionReason}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Badge
                  label={isPaid ? 'To‘langan' : isRejected ? 'Rad etildi' : isOverdue ? 'Qarzdorlik' : 'Kutilmoqda'}
                  variant={isPaid ? 'success' : isRejected || isOverdue ? 'danger' : 'warning'}
                />
                {isRejected && (
                  <TouchableOpacity onPress={() => setSubmitModalOpen(true)}>
                    <Text style={{ color: c.primary, fontSize: 11, fontWeight: '700' }}>Qayta yuborish →</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ReceiptModal visible={Boolean(selectedReceipt)} payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      <SubmitReceiptModal
        visible={submitModalOpen}
        cards={cards}
        defaultAmount={overview?.payableAmount || overview?.debtAmount || overview?.monthlyFee || 1800000}
        loading={submitMut.isPending}
        onSubmit={async (input) => { await submitMut.mutateAsync(input); }}
        onClose={() => setSubmitModalOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  balanceCard: { borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  kpiBox: { flex: 1, padding: spacing.sm, borderRadius: radius.md },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  kpiVal: { fontSize: typography.base, fontWeight: '800', marginTop: 2 },
  sickBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginTop: spacing.sm },
  sickText: { flex: 1, fontSize: 11, fontWeight: '700' },
  bankCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginTop: spacing.sm },
  bankName: { fontSize: 11, fontWeight: '600' },
  cardNumber: { fontSize: typography.base, fontWeight: '800', marginTop: 2, letterSpacing: 0.5 },
  sectionTitle: { fontSize: typography.base, fontWeight: '700', marginBottom: spacing.sm },
  payRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.sm, gap: spacing.sm },
  payMonth: { fontSize: typography.sm, fontWeight: '700' },
  payMeta: { fontSize: 11, marginTop: 2 },
  rejectReason: { fontSize: 11, fontWeight: '600', marginTop: 4 },
});
