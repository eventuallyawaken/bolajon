import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCheck, Save, Send, ShieldCheck, MessageSquare, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { opsApi } from '../api/opsApi';
import { telegramApi } from '../../../shared/api/sharedServices';
import {
  useErpGroups,
  useErpAttendance,
  useErpPickups,
  useConfirmPickupMutation,
  useInvalidateErp,
} from '../hooks/useErpQueries';
import type { AttendanceRecordItem } from '../types';
import { PickupsListCard } from '../components/PickupsListCard';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';

export const StaffAttendanceScreen: React.FC = () => {
  const c = useThemeColors();
  const branchId = useAuthStore((s) => s.activeBranchId);
  const date = new Date().toISOString().slice(0, 10);
  const groupsQuery = useErpGroups(branchId);
  const groups = groupsQuery.data || [];
  const [groupId, setGroupId] = useState('');
  const activeGroupId = groupId || groups[0]?.id || '';

  const attQuery = useErpAttendance(activeGroupId, date);
  const pickupsQuery = useErpPickups(date);
  const confirmPickupMut = useConfirmPickupMutation();
  const invalidate = useInvalidateErp();

  const [rows, setRows] = useState<AttendanceRecordItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [pickupsOpen, setPickupsOpen] = useState(false);

  useEffect(() => {
    if (attQuery.data) setRows(attQuery.data);
  }, [attQuery.data]);

  const setStatus = (idx: number, status: AttendanceRecordItem['status']) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, status, isPresent: status === 'present' || status === 'late' } : r)));
  };

  const adjustTemp = (idx: number, delta: number) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const temp = Math.round((Number(r.temperature || 36.6) + delta) * 10) / 10;
        return { ...r, temperature: temp, healthStatus: temp >= 37.2 ? 'fever' : 'healthy' };
      })
    );
  };

  const handleSave = async () => {
    if (!activeGroupId) return;
    setSaving(true);
    try {
      const res = await opsApi.saveAttendance(activeGroupId, date, rows);
      invalidate();
      Alert.alert('Saqlandi', res?.message || 'Davomat va tibbiy filtr saqlandi.');
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAll = async () => {
    if (!activeGroupId) return;
    setSaving(true);
    try {
      await opsApi.markAllPresent(activeGroupId, date);
      await attQuery.refetch();
      Alert.alert('Tayyor', 'Guruhdagi barcha bolalar kelgan deb belgilandi.');
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleSendAlerts = async (dailyReport: boolean) => {
    setSaving(true);
    try {
      const res = dailyReport
        ? await telegramApi.sendDailyReports(date)
        : await opsApi.sendAttendanceSms(activeGroupId, date);
      Alert.alert('Yuborildi', res.message);
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  if (groupsQuery.isLoading || attQuery.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Davomat yuklanmoqda..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={attQuery.isRefetching} onRefresh={() => { void attQuery.refetch(); }} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Kunlik Davomat"
          subtitle={`${date} • ${rows.filter((r) => r.status === 'present').length}/${rows.length} kelgan`}
          rightAction={<NotificationBellButton />}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
          {groups.map((g) => (
            <TouchableOpacity
              key={g.id}
              onPress={() => setGroupId(g.id)}
              style={[styles.groupPill, { backgroundColor: activeGroupId === g.id ? c.primary : c.surface, borderColor: activeGroupId === g.id ? c.primary : c.borderLight }]}
            >
              <Text style={{ color: activeGroupId === g.id ? '#FFF' : c.textPrimary, fontSize: 12, fontWeight: '700' }}>{g.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.actionsBar}>
          <Button title="Hammasi keldi" size="sm" variant="outline" icon={<CheckCheck size={14} color={c.primary} />} onPress={handleMarkAll} style={{ flex: 1 }} />
          <Button
            title={`Olib ketish (${(pickupsQuery.data || []).filter((p) => p.status === 'active').length})`}
            size="sm"
            variant="secondary"
            icon={<ShieldCheck size={14} color={c.textPrimary} />}
            onPress={() => setPickupsOpen(true)}
            style={{ flex: 1 }}
          />
        </View>

        {rows.map((r, idx) => (
          <View key={r.childId} style={[styles.rowCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.rowTop}>
              <Text style={[styles.name, { color: c.textPrimary }]}>{r.childName}</Text>
              <View style={styles.tempWrap}>
                <TouchableOpacity onPress={() => adjustTemp(idx, -0.2)} style={[styles.tempBtn, { backgroundColor: c.subtle }]}><Text>-</Text></TouchableOpacity>
                <Text style={[styles.tempText, { color: r.temperature >= 37.2 ? c.dangerText : c.textPrimary }]}>
                  {Number(r.temperature || 36.6).toFixed(1)}°
                </Text>
                <TouchableOpacity onPress={() => adjustTemp(idx, 0.2)} style={[styles.tempBtn, { backgroundColor: c.subtle }]}><Text>+</Text></TouchableOpacity>
              </View>
            </View>

            {(r.allergies.length > 0 || r.dislikedFoods.length > 0 || r.foodNote) && (
              <View style={styles.foodBadges}>
                {r.allergies.length > 0 && (
                  <Text style={[styles.foodTag, { backgroundColor: c.dangerBg, color: c.dangerText }]}>
                    Allergiya: {r.allergies.join(', ')}
                  </Text>
                )}
                {r.dislikedFoods.length > 0 && (
                  <Text style={[styles.foodTag, { backgroundColor: c.warningBg, color: c.warningText }]}>
                    Yoqtirmaydi: {r.dislikedFoods.join(', ')}
                  </Text>
                )}
                {r.foodNote ? (
                  <Text style={[styles.foodTag, { backgroundColor: c.infoBg, color: c.infoText }]}>{r.foodNote}</Text>
                ) : null}
              </View>
            )}

            <View style={styles.statusRow}>
              {[
                { id: 'present', label: 'Keldi', bg: c.successBg, fg: c.successText },
                { id: 'excused', label: 'Sababli', bg: c.infoBg, fg: c.infoText },
                { id: 'absent', label: 'Kelmadi', bg: c.dangerBg, fg: c.dangerText },
              ].map((st) => {
                const active = r.status === st.id;
                return (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => setStatus(idx, st.id as any)}
                    style={[styles.stBtn, { backgroundColor: active ? st.bg : c.subtle, borderColor: active ? st.fg : c.borderSubtle }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? st.fg : c.textMuted }}>{st.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        <Button title="Davomatni saqlash" loading={saving} icon={<Save size={15} color="#FFF" />} onPress={handleSave} style={{ marginTop: spacing.sm }} />
        <View style={styles.actionsBar}>
          <Button title="Telegram/SMS xabar" size="sm" variant="outline" icon={<MessageSquare size={14} color={c.primary} />} onPress={() => handleSendAlerts(false)} style={{ flex: 1 }} />
          <Button title="Kunlik hisobot" size="sm" variant="secondary" icon={<Send size={14} color={c.textPrimary} />} onPress={() => handleSendAlerts(true)} style={{ flex: 1 }} />
        </View>
      </ScrollView>

      <Modal visible={pickupsOpen} transparent animationType="slide" onRequestClose={() => setPickupsOpen(false)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: c.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.textPrimary }]}>Kim olib ketadi? (Tasdiqlash)</Text>
              <TouchableOpacity onPress={() => setPickupsOpen(false)}><X size={20} color={c.textSecondary} /></TouchableOpacity>
            </View>
            <ScrollView>
              <PickupsListCard items={pickupsQuery.data || []} onConfirm={async (id) => { await confirmPickupMut.mutateAsync(id); }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  groupPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, marginRight: 8 },
  actionsBar: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.sm },
  rowCard: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  name: { flex: 1, fontSize: typography.sm, fontWeight: '700' },
  tempWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tempBtn: { width: 26, height: 26, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  tempText: { fontSize: typography.xs, fontWeight: '700', minWidth: 38, textAlign: 'center' },
  foodBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8 },
  foodTag: { fontSize: 10, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  statusRow: { flexDirection: 'row', gap: 6 },
  stBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '82%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: typography.base, fontWeight: '700' },
});
