import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../api/coreApi';
import { useErpSettings, useInvalidateErp } from '../hooks/useErpQueries';
import { StatusToggle } from '../../../shared/ui/StatusToggle';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

export const DirectorSettingsSection: React.FC = () => {
  const c = useThemeColors();
  const { data } = useErpSettings();
  const invalidate = useInvalidateErp();

  const [monthlyFee, setMonthlyFee] = useState('1800000');
  const [autoInvoice, setAutoInvoice] = useState(true);
  const [sickEnabled, setSickEnabled] = useState(true);
  const [sickMode, setSickMode] = useState<'auto_daily' | 'fixed_amount'>('auto_daily');
  const [fixedAmount, setFixedAmount] = useState('35000');
  const [workDays, setWorkDays] = useState('22');
  const [telegramEnabled, setTelegramEnabled] = useState(true);
  const [directorSummary, setDirectorSummary] = useState(true);
  const [parentReport, setParentReport] = useState(true);
  const [camerasEnabled, setCamerasEnabled] = useState(true);
  const [hideCamerasOnWeekends, setHideCamerasOnWeekends] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      setMonthlyFee(String(data.monthlyFee ?? 1800000));
      setAutoInvoice(Boolean(data.autoInvoiceOnFirstDay));
      setSickEnabled(Boolean(data.sickDayDeductionEnabled));
      setSickMode(data.sickDayDeductionMode === 'fixed_amount' ? 'fixed_amount' : 'auto_daily');
      setFixedAmount(String(data.sickDayFixedAmount ?? 35000));
      setWorkDays(String(data.billingWorkDaysPerMonth ?? 22));
      setTelegramEnabled(Boolean(data.telegramBotEnabled));
      setDirectorSummary(Boolean(data.directorDailySummaryEnabled));
      setParentReport(Boolean(data.parentDailyReportEnabled));
      setCamerasEnabled(data.camerasEnabled !== false);
      setHideCamerasOnWeekends(data.hideCamerasOnWeekends !== false);
    }
  }, [data]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await coreApi.updateSettings({
        monthlyFee: Number(monthlyFee) || 1800000,
        autoInvoiceOnFirstDay: autoInvoice,
        sickDayDeductionEnabled: sickEnabled,
        sickDayDeductionMode: sickMode,
        sickDayFixedAmount: Number(fixedAmount) || 0,
        billingWorkDaysPerMonth: Number(workDays) || 22,
        telegramBotEnabled: telegramEnabled,
        directorDailySummaryEnabled: directorSummary,
        parentDailyReportEnabled: parentReport,
        camerasEnabled,
        hideCamerasOnWeekends,
      });
      invalidate();
      Alert.alert('Saqlandi', 'Direktor sozlamalari muvaffaqiyatli saqlandi.');
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <Text style={[styles.title, { color: c.textPrimary }]}>Moliyaviy va Telegram Sozlamalari</Text>

      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <Input label="Standart oylik to‘lov" value={monthlyFee} onChangeText={setMonthlyFee} keyboardType="numeric" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Oylik ish kunlari" value={workDays} onChangeText={setWorkDays} keyboardType="numeric" />
        </View>
      </View>

      <ToggleRow label="1-sana avtomatik hisob-faktura" val={autoInvoice} onChange={setAutoInvoice} c={c} />
      <ToggleRow label="Kasal kunlar pulini ayirish (Pereraschyot)" val={sickEnabled} onChange={setSickEnabled} c={c} />

      {sickEnabled && (
        <View style={styles.modeWrap}>
          <View style={styles.chipRow}>
            {[
              { id: 'auto_daily', label: 'Bolaning kunligidan avtomatik' },
              { id: 'fixed_amount', label: 'Aniq kunlik stavka' },
            ].map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => setSickMode(m.id as any)}
                style={[styles.chip, { backgroundColor: sickMode === m.id ? c.primarySoft : c.subtle, borderColor: sickMode === m.id ? c.primary : c.borderLight }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: sickMode === m.id ? c.primaryDark : c.textSecondary }}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {sickMode === 'fixed_amount' && (
            <Input label="1 kunlik chegirish summasi (so‘m)" value={fixedAmount} onChangeText={setFixedAmount} keyboardType="numeric" />
          )}
        </View>
      )}

      <ToggleRow label="Telegram bot xabarlari faol" val={telegramEnabled} onChange={setTelegramEnabled} c={c} />
      <ToggleRow label="19:00 Direktor kunlik svodkasi" val={directorSummary} onChange={setDirectorSummary} c={c} />
      <ToggleRow label="18:00 Ota-ona kunlik hisoboti" val={parentReport} onChange={setParentReport} c={c} />
      <ToggleRow label="Ota-onalar uchun jonli kameralar yoqilgan" val={camerasEnabled} onChange={setCamerasEnabled} c={c} />
      <ToggleRow label="Shanba–Yakshanba dam olish kunlari kameralarni yopish" val={hideCamerasOnWeekends} onChange={setHideCamerasOnWeekends} c={c} />

      <Button title="Sozlamalarni saqlash" loading={saving} onPress={handleSave} style={{ marginTop: spacing.sm }} />
    </View>
  );
};

const ToggleRow = ({
  label,
  val,
  onChange,
  c,
}: {
  label: string;
  val: boolean;
  onChange: (v: boolean) => void;
  c: ReturnType<typeof useThemeColors>;
}) => (
  <View style={[styles.toggleRow, { borderBottomColor: c.borderSubtle }]}>
    <Text style={[styles.toggleLabel, { color: c.textPrimary }]}>{label}</Text>
    <StatusToggle checked={val} onToggle={onChange} />
  </View>
);

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  title: { fontSize: typography.base, fontWeight: '700', marginBottom: spacing.md },
  row2: { flexDirection: 'row', gap: spacing.sm },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, gap: 8 },
  toggleLabel: { flex: 1, fontSize: typography.xs, fontWeight: '600' },
  modeWrap: { marginTop: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
});
