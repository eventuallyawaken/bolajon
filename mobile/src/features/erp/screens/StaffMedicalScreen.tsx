import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stethoscope, Plus, Thermometer, AlertCircle } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { useErpMedical, useInvalidateErp } from '../hooks/useErpQueries';
import { MedicalRecordModal } from '../components/MedicalModals';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';
import { ErrorState } from '../../../shared/ui/ErrorState';

export const StaffMedicalScreen: React.FC = () => {
  const c = useThemeColors();
  const [tab, setTab] = useState<'flagged' | 'records' | 'allergies'>('flagged');
  const [modalOpen, setModalOpen] = useState(false);

  const medQ = useErpMedical();
  const invalidate = useInvalidateErp();

  if (medQ.isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <LoadingSpinner message="Tibbiyot markazi yuklanmoqda..." />
      </SafeAreaView>
    );
  }
  if (medQ.isError) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
        <ErrorState message={extractApiError(medQ.error)} onRetry={() => medQ.refetch()} />
      </SafeAreaView>
    );
  }

  const data = medQ.data;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={medQ.isRefetching} onRefresh={() => { void medQ.refetch(); }} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Tibbiyot Markazi"
          subtitle={`Kuzatuvda: ${data?.kpis.flaggedCount || 0} • Allergiya: ${data?.kpis.allergyChildrenCount || 0}`}
          rightAction={<NotificationBellButton />}
        />

        <Button
          title="+ Tibbiy yozuv / Emlash / Kasallik"
          icon={<Plus size={15} color="#FFF" />}
          onPress={() => setModalOpen(true)}
          style={{ marginBottom: spacing.md }}
        />

        <View style={styles.tabRow}>
          {[
            { id: 'flagged', label: 'Kuzatuvdagilar' },
            { id: 'records', label: 'Yozuvlar' },
            { id: 'allergies', label: 'Allergiyalar' },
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

        {tab === 'flagged' && (
          (data?.flaggedAttendances || []).length === 0 ? (
            <Text style={[styles.empty, { color: c.textMuted }]}>Bugun harorat yoki shikoyat bilan belgilangan bolalar yo‘q</Text>
          ) : (
            (data?.flaggedAttendances || []).map((f) => (
              <View key={f.id} style={[styles.card, { backgroundColor: c.warningBg, borderColor: c.warning }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: c.textPrimary }]}>{f.childName} ({f.groupName})</Text>
                  <View style={styles.rowCenter}>
                    <Thermometer size={14} color={c.danger} />
                    <Text style={{ fontWeight: '800', color: c.dangerText }}>{f.temperature}°C</Text>
                  </View>
                </View>
                <Text style={[styles.sub, { color: c.textSecondary }]}>{f.healthStatus} • {f.notes}</Text>
              </View>
            ))
          )
        )}

        {tab === 'records' && (
          (data?.recentRecords || []).map((rec) => (
            <View key={rec.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <View style={styles.rowCenter}>
                <Stethoscope size={15} color={c.primary} />
                <Text style={[styles.title, { color: c.textPrimary }]}>{rec.childName} ({rec.recordType})</Text>
              </View>
              <Text style={[styles.sub, { color: c.textSecondary }]}>{rec.description}</Text>
              <Text style={[styles.date, { color: c.textMuted }]}>{rec.checkedAt}</Text>
            </View>
          ))
        )}

        {tab === 'allergies' && (
          (data?.allergyChildren || []).map((ch) => (
            <View key={ch.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <View style={styles.rowCenter}>
                <AlertCircle size={15} color={c.danger} />
                <Text style={[styles.title, { color: c.textPrimary }]}>{ch.fullName} ({ch.groupName})</Text>
              </View>
              <Text style={[styles.sub, { color: c.dangerText }]}>Allergiya: {ch.allergies}</Text>
              {ch.medicalNotes ? <Text style={[styles.date, { color: c.textSecondary }]}>{ch.medicalNotes}</Text> : null}
            </View>
          ))
        )}
      </ScrollView>

      <MedicalRecordModal
        visible={modalOpen}
        childrenList={data?.childrenList || []}
        onSaved={invalidate}
        onClose={() => setModalOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  tabRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 4 },
  date: { fontSize: 11, marginTop: 4 },
  empty: { textAlign: 'center', marginTop: spacing.xl, fontSize: typography.xs },
});
