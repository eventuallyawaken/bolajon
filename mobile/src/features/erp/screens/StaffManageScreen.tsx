import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Plus, Trash2, Edit2, Users, Building2, Settings, Stethoscope, Utensils, Baby } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { formatCurrency } from '../../../shared/lib/formatters';
import { coreApi } from '../api/coreApi';
import { useErpStaff, useErpGroups, useErpBranches, useInvalidateErp } from '../hooks/useErpQueries';
import type { StaffMemberItem } from '../types';
import { StaffFormModal } from '../components/StaffFormModal';
import { GroupFormModal, BranchFormModal } from '../components/GroupBranchModals';
import { DirectorSettingsSection } from '../components/DirectorSettingsSection';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';

export const StaffManageScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const [tab, setTab] = useState<'staff' | 'groups' | 'branches' | 'settings'>('staff');
  const [staffModal, setStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMemberItem | null>(null);
  const [groupModal, setGroupModal] = useState(false);
  const [branchModal, setBranchModal] = useState(false);

  const staffQ = useErpStaff();
  const groupsQ = useErpGroups();
  const branchesQ = useErpBranches();
  const invalidate = useInvalidateErp();

  const delStaff = (id: string, name: string) => {
    Alert.alert('O‘chirish', `${name} ni o‘chirasizmi?`, [
      { text: 'Bekor', style: 'cancel' },
      { text: 'Ha', style: 'destructive', onPress: async () => { await coreApi.deleteStaff(id); invalidate(); } },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={staffQ.isRefetching} onRefresh={invalidate} colors={[c.primary]} />}
      >
        <ScreenHeader
          title="Bog‘cha Boshqaruvi"
          subtitle="Xodimlar, Guruhlar, Filiallar va Sozlamalar"
          rightAction={<NotificationBellButton />}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
          <View style={styles.shortcutRow}>
            <TouchableOpacity onPress={() => router.push('/(staff)/children' as any)} style={[styles.shortcut, { backgroundColor: c.primarySoft, borderColor: c.primaryBorder }]}>
              <Baby size={14} color={c.primaryDark} /><Text style={[styles.shortcutText, { color: c.primaryDark }]}>Bolalar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(staff)/warehouse' as any)} style={[styles.shortcut, { backgroundColor: c.warningBg, borderColor: c.warning }]}>
              <Utensils size={14} color={c.warningText} /><Text style={[styles.shortcutText, { color: c.warningText }]}>Menyu & Ombor</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(staff)/medical' as any)} style={[styles.shortcut, { backgroundColor: c.infoBg, borderColor: c.info }]}>
              <Stethoscope size={14} color={c.infoText} /><Text style={[styles.shortcutText, { color: c.infoText }]}>Tibbiyot</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.tabRow}>
          {[
            { id: 'staff', label: 'Xodimlar', Icon: Users },
            { id: 'groups', label: 'Guruhlar', Icon: Users },
            { id: 'branches', label: 'Filiallar', Icon: Building2 },
            { id: 'settings', label: 'Sozlamalar', Icon: Settings },
          ].map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setTab(t.id as any)}
              style={[styles.tabBtn, { backgroundColor: tab === t.id ? c.primary : c.surface, borderColor: tab === t.id ? c.primary : c.borderLight }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: tab === t.id ? '#FFF' : c.textPrimary }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'staff' && (
          <>
            <Button title="+ Xodim va Login qo‘shish" icon={<Plus size={15} color="#FFF" />} onPress={() => { setEditingStaff(null); setStaffModal(true); }} style={{ marginBottom: spacing.md }} />
            {(staffQ.data || []).map((st) => (
              <View key={st.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{st.fullName}</Text>
                    <Text style={[styles.sub, { color: c.primaryDark }]}>{st.role} {st.groupAssigned ? `• ${st.groupAssigned}` : ''}</Text>
                    <Text style={[styles.sub, { color: c.textMuted }]}>
                      {st.username ? `Login: ${st.username} • ` : ''}{st.phone} • {formatCurrency(st.salary)}
                    </Text>
                  </View>
                  <View style={styles.iconsRow}>
                    <TouchableOpacity onPress={() => { setEditingStaff(st); setStaffModal(true); }}><Edit2 size={16} color={c.primary} /></TouchableOpacity>
                    <TouchableOpacity onPress={() => delStaff(st.id, st.fullName)}><Trash2 size={16} color={c.danger} /></TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'groups' && (
          <>
            <Button title="+ Yangi guruh" icon={<Plus size={15} color="#FFF" />} onPress={() => setGroupModal(true)} style={{ marginBottom: spacing.md }} />
            {(groupsQ.data || []).map((g) => (
              <View key={g.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: c.textPrimary }]}>{g.name} ({g.ageRange})</Text>
                    <Text style={[styles.sub, { color: c.textSecondary }]}>Tarbiyachi: {g.mainTeacher} • {g.currentCount}/{g.capacity} bola</Text>
                  </View>
                  <TouchableOpacity onPress={async () => { await coreApi.deleteGroup(g.id); invalidate(); }}>
                    <Trash2 size={16} color={c.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'branches' && (
          <>
            <Button title="+ Yangi filial" icon={<Plus size={15} color="#FFF" />} onPress={() => setBranchModal(true)} style={{ marginBottom: spacing.md }} />
            {(branchesQ.data || []).map((b) => (
              <View key={b.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
                <Text style={[styles.title, { color: c.textPrimary }]}>{b.name}</Text>
                <Text style={[styles.sub, { color: c.textSecondary }]}>{b.address} • {b.manager} • {b.phone}</Text>
              </View>
            ))}
          </>
        )}

        {tab === 'settings' && <DirectorSettingsSection />}
      </ScrollView>

      <StaffFormModal visible={staffModal} editing={editingStaff} onSaved={invalidate} onClose={() => setStaffModal(false)} />
      <GroupFormModal visible={groupModal} onSaved={invalidate} onClose={() => setGroupModal(false)} />
      <BranchFormModal visible={branchModal} onSaved={invalidate} onClose={() => setBranchModal(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  shortcutRow: { flexDirection: 'row', gap: 8 },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1 },
  shortcutText: { fontSize: 12, fontWeight: '700' },
  tabRow: { flexDirection: 'row', gap: 6, marginBottom: spacing.md },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  iconsRow: { flexDirection: 'row', gap: 14 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 2 },
});
