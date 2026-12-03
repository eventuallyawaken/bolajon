import React, { useState } from 'react';
import { View, Text, ScrollView, Modal, TouchableOpacity, Alert, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Plus, LogIn, LogOut, Trash2, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { useThemeColors } from '../../shared/theme/useThemeStore';
import { useAuthStore, getDefaultRouteForRole } from '../../shared/store/useAuthStore';
import { http, extractApiError } from '../../shared/api/http';
import { ScreenHeader } from '../../shared/ui/ScreenHeader';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';

export const SuperadminScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const qc = useQueryClient();
  const { startImpersonation, logout } = useAuthStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [password, setPassword] = useState('Password123!');
  const [saving, setSaving] = useState(false);

  const tenantsQ = useQuery({
    queryKey: ['superadmin', 'tenants'],
    queryFn: async () => (await http.get('/superadmin/tenants')).data?.data || [],
  });

  const kpisQ = useQuery({
    queryKey: ['superadmin', 'kpis'],
    queryFn: async () => (await http.get('/superadmin/kpis')).data?.data || {},
  });

  const handleImpersonate = async (tenantId: string) => {
    try {
      const res = await http.post(`/superadmin/tenants/${tenantId}/impersonate`);
      const d = res.data?.data || res.data;
      await startImpersonation(d.user, d.accessToken || d.token, d.refreshToken || null);
      router.replace(getDefaultRouteForRole('director') as any);
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    }
  };

  const handleCreate = async () => {
    if (!name.trim() || !directorName.trim() || phone.replace(/\D/g, '').length < 9) {
      Alert.alert('Diqqat', 'Bog‘cha, direktor va telefon raqamini kiriting.');
      return;
    }
    setSaving(true);
    try {
      await http.post('/superadmin/tenants', {
        name: name.trim(),
        directorName: directorName.trim(),
        phone: phone.trim(),
        password,
      });
      setName('');
      setModalOpen(false);
      qc.invalidateQueries({ queryKey: ['superadmin'] });
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={tenantsQ.isRefetching} onRefresh={() => { void tenantsQ.refetch(); }} colors={[c.primary]} />}
      >
        <ScreenHeader title="Superadmin SaaS" subtitle={`Bog‘chalar: ${(tenantsQ.data || []).length} ta`} />

        <View style={[styles.kpiBox, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <Shield size={18} color={c.primary} />
          <Text style={[styles.kpiText, { color: c.textPrimary }]}>
            Jami tashkilotlar: {kpisQ.data?.totalTenants ?? (tenantsQ.data || []).length}
          </Text>
        </View>

        <View style={styles.topBtns}>
          <Button title="+ Yangi bog‘cha" icon={<Plus size={15} color="#FFF" />} onPress={() => setModalOpen(true)} style={{ flex: 1 }} />
          <Button
            title="Chiqish"
            variant="danger"
            icon={<LogOut size={15} color="#FFF" />}
            onPress={async () => {
              await logout();
              router.replace('/(auth)/login');
            }}
          />
        </View>

        {(tenantsQ.data || []).map((t: any) => (
          <View key={t.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: c.textPrimary }]}>{t.name}</Text>
                <Text style={[styles.sub, { color: c.textSecondary }]}>{t.slug} • {t.planName || 'Pro'}</Text>
              </View>
              <Badge label={t.status || 'active'} variant={t.status === 'suspended' ? 'danger' : 'success'} />
            </View>
            <View style={styles.cardBtns}>
              <Button title="Kabinetga kirish" size="sm" variant="outline" icon={<LogIn size={13} color={c.primary} />} onPress={() => handleImpersonate(t.id)} style={{ flex: 1 }} />
              <TouchableOpacity
                onPress={async () => {
                  await http.delete(`/superadmin/tenants/${t.id}`);
                  qc.invalidateQueries({ queryKey: ['superadmin'] });
                }}
                style={[styles.delBtn, { backgroundColor: c.dangerBg }]}
              >
                <Trash2 size={15} color={c.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: c.textPrimary }]}>Yangi bog‘cha yaratish</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}><X size={20} color={c.textSecondary} /></TouchableOpacity>
            </View>
            <Input label="Bog‘cha nomi" value={name} onChangeText={setName} />
            <Input label="Direktor ismi" value={directorName} onChangeText={setDirectorName} />
            <Input label="Direktor telefoni" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Input label="Parol" value={password} onChangeText={setPassword} isPassword />
            <Button title="Yaratish" loading={saving} onPress={handleCreate} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.sm },
  kpiText: { fontSize: typography.sm, fontWeight: '700' },
  topBtns: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 2 },
  cardBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  delBtn: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg },
  modalTitle: { fontSize: typography.lg, fontWeight: '700' },
});
