import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CreditCard, Plus, Send, Calculator, FileSpreadsheet, Trash2 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { formatCurrency } from '../../../shared/lib/formatters';
import { opsApi } from '../api/opsApi';
import {
  useErpPayments,
  useErpPaymentKpis,
  useErpCards,
  useErpExpenses,
  useErpCashSummary,
  useErpChildren,
  useInvalidateErp,
} from '../hooks/useErpQueries';
import type { ErpPaymentItem } from '../types';
import {
  ReceiptReviewModal,
  CreateCardModal,
  CreateExpenseModal,
  CreatePaymentModal,
} from '../components/FinanceModals';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';

export const StaffFinanceScreen: React.FC = () => {
  const c = useThemeColors();
  const branchId = useAuthStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<'payments' | 'cards' | 'expenses'>('payments');
  const [reviewing, setReviewing] = useState<ErpPaymentItem | null>(null);
  const [payModal, setPayModal] = useState(false);
  const [cardModal, setCardModal] = useState(false);
  const [expModal, setExpModal] = useState(false);
  const [busy, setBusy] = useState(false);

  const paymentsQ = useErpPayments();
  const kpisQ = useErpPaymentKpis();
  const cardsQ = useErpCards();
  const expQ = useErpExpenses();
  const cashQ = useErpCashSummary();
  const childrenQ = useErpChildren(branchId);
  const invalidate = useInvalidateErp();

  const runAction = async (fn: () => Promise<{ message: string }>) => {
    setBusy(true);
    try {
      const res = await fn();
      invalidate();
      Alert.alert('Bajarildi', res.message);
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={paymentsQ.isRefetching} onRefresh={invalidate} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Moliya va Kassa"
          subtitle={kpisQ.data ? `Kutilayotgan cheklar: ${kpisQ.data.pendingCount} ta` : 'To‘lovlar, kartalar va xarajatlar'}
          rightAction={<NotificationBellButton />}
        />

        <View style={styles.tabRow}>
          {[
            { id: 'payments', label: 'To‘lovlar' },
            { id: 'cards', label: 'Bank kartalari' },
            { id: 'expenses', label: 'Xarajatlar' },
          ].map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setTab(t.id as any)}
              style={[styles.tabBtn, { backgroundColor: tab === t.id ? c.primary : c.surface, borderColor: tab === t.id ? c.primary : c.borderLight }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: tab === t.id ? '#FFF' : c.textPrimary }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'payments' && (
          <>
            <View style={styles.actionGrid}>
              <Button title="+ To‘lov" size="sm" icon={<Plus size={14} color="#FFF" />} onPress={() => setPayModal(true)} style={{ flex: 1 }} />
              <Button title="1-sana faktura" size="sm" variant="outline" loading={busy} icon={<FileSpreadsheet size={14} color={c.primary} />} onPress={() => runAction(opsApi.generateMonthlyInvoices)} style={{ flex: 1 }} />
            </View>
            <View style={styles.actionGrid}>
              <Button title="Qayta hisob" size="sm" variant="secondary" loading={busy} icon={<Calculator size={14} color={c.textPrimary} />} onPress={() => runAction(opsApi.recalculateInvoices)} style={{ flex: 1 }} />
              <Button title="Qarzdor eslatma" size="sm" variant="secondary" loading={busy} icon={<Send size={14} color={c.textPrimary} />} onPress={() => runAction(opsApi.remindDebtors)} style={{ flex: 1 }} />
            </View>

            {(paymentsQ.data || []).map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setReviewing(p)}
                style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{p.childName}</Text>
                    <Text style={[styles.sub, { color: c.textSecondary }]}>
                      {p.month} • {formatCurrency(p.amount)} • {p.method}
                    </Text>
                  </View>
                  <Badge
                    label={p.status === 'paid' ? 'To‘landi' : p.status === 'pending' ? 'Tekshirish' : p.status === 'rejected' ? 'Rad' : 'Qarz'}
                    variant={p.status === 'paid' ? 'success' : p.status === 'pending' ? 'warning' : 'danger'}
                  />
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {tab === 'cards' && (
          <>
            <Button title="+ Yangi bank kartasi" icon={<CreditCard size={15} color="#FFF" />} onPress={() => setCardModal(true)} style={{ marginBottom: spacing.md }} />
            {(cardsQ.data || []).map((card) => (
              <View key={card.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{card.bankName} ({card.cardType.toUpperCase()})</Text>
                    <Text style={[styles.sub, { color: c.textPrimary, fontWeight: '700' }]}>{card.cardNumber}</Text>
                    <Text style={[styles.sub, { color: c.textMuted }]}>{card.cardHolder}</Text>
                  </View>
                  <TouchableOpacity onPress={async () => { await opsApi.deleteCard(card.id); invalidate(); }}>
                    <Trash2 size={16} color={c.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'expenses' && (
          <>
            {cashQ.data && (
              <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <Text style={[styles.sub, { color: c.textSecondary }]}>Naqd kassa: {formatCurrency(cashQ.data.cashBalance)}</Text>
                <Text style={[styles.sub, { color: c.textSecondary }]}>Bank hisobi: {formatCurrency(cashQ.data.bankBalance)}</Text>
                <Text style={[styles.title, { color: c.dangerText, marginTop: 4 }]}>Oylik xarajat: {formatCurrency(cashQ.data.totalSpentThisMonth)}</Text>
              </View>
            )}
            <Button title="+ Xarajat qo‘shish" icon={<Plus size={15} color="#FFF" />} onPress={() => setExpModal(true)} style={{ marginBottom: spacing.md }} />
            {(expQ.data || []).map((e) => (
              <View key={e.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <Text style={[styles.title, { color: c.textPrimary }]}>{e.title} • {formatCurrency(e.amount)}</Text>
                <Text style={[styles.sub, { color: c.textSecondary }]}>{e.category} • {e.recipient} • {e.date}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <ReceiptReviewModal payment={reviewing} onUpdated={invalidate} onClose={() => setReviewing(null)} />
      <CreateCardModal visible={cardModal} onSaved={invalidate} onClose={() => setCardModal(false)} />
      <CreateExpenseModal visible={expModal} onSaved={invalidate} onClose={() => setExpModal(false)} />
      <CreatePaymentModal visible={payModal} childrenList={childrenQ.data || []} onSaved={invalidate} onClose={() => setPayModal(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  tabRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  actionGrid: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 2 },
});
