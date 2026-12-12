import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Linking, Alert, RefreshControl, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Search, UserPlus, Phone, Trash2 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../api/coreApi';
import { useErpChildren, useErpGroups, useInvalidateErp } from '../hooks/useErpQueries';
import { AdmitChildModal } from '../components/AdmitChildModal';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { Avatar } from '../../../shared/ui/Avatar';
import { Button } from '../../../shared/ui/Button';

export const StaffChildrenScreen: React.FC = () => {
  const c = useThemeColors();
  const router = useRouter();
  const { admit } = useLocalSearchParams<{ admit?: string }>();
  const { role, activeBranchId } = useAuthStore();
  const canAdmit = role === 'director' || role === 'teacher';
  const canDelete = role === 'director';

  const childrenQuery = useErpChildren(activeBranchId);
  const groupsQuery = useErpGroups(activeBranchId);
  const invalidate = useInvalidateErp();
  const [search, setSearch] = useState('');
  const [admitOpen, setAdmitOpen] = useState(false);

  useEffect(() => {
    if (admit === '1' && canAdmit) {
      setAdmitOpen(true);
    }
  }, [admit, canAdmit]);

  const list = (childrenQuery.data || []).filter((ch) =>
    `${ch.fullName} ${ch.groupName} ${ch.parentName}`.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: string, name: string) => {
    Alert.alert('O‘chirish', `${name} ni ro‘yxatdan o‘chirasizmi?`, [
      { text: 'Bekor', style: 'cancel' },
      {
        text: 'O‘chirish',
        style: 'destructive',
        onPress: async () => {
          try {
            await coreApi.deleteChild(id);
            invalidate();
          } catch (e) {
            Alert.alert('Xatolik', extractApiError(e));
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader subtitle="BOLALAR RO‘YXATI" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={childrenQuery.isRefetching} onRefresh={() => { void childrenQuery.refetch(); }} colors={[c.primary]} />}
      >

        <View style={styles.topActions}>
          <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <Search size={16} color={c.textMuted} />
            <TextInput
              placeholder="Ism yoki guruh bo‘yicha qidirish..."
              placeholderTextColor={c.textMuted}
              value={search}
              onChangeText={setSearch}
              style={[styles.searchInput, { color: c.textPrimary }]}
            />
          </View>
          {canAdmit && (
            <Button title="Qabul" size="sm" icon={<UserPlus size={14} color="#FFF" />} onPress={() => setAdmitOpen(true)} />
          )}
        </View>

        {list.map((ch) => (
          <View key={ch.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={styles.row}>
              <Avatar name={ch.fullName} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: c.textPrimary }]}>{ch.fullName}</Text>
                <Text style={[styles.meta, { color: c.textSecondary }]}>
                  {ch.groupName} • Ota-ona: {ch.parentName}
                </Text>
                <Text style={[styles.meta, { color: c.textMuted }]}>
                  {ch.parentUsername ? `Login: ${ch.parentUsername} • ` : ''}{ch.parentPhone}
                </Text>
              </View>
              <View style={styles.iconCol}>
                {ch.parentPhone ? (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${ch.parentPhone.replace(/\s+/g, '')}`)} style={[styles.miniBtn, { backgroundColor: c.successBg }]}>
                    <Phone size={15} color={c.success} />
                  </TouchableOpacity>
                ) : null}
                {canDelete && (
                  <TouchableOpacity onPress={() => handleDelete(ch.id, ch.fullName)} style={[styles.miniBtn, { backgroundColor: c.dangerBg }]}>
                    <Trash2 size={15} color={c.danger} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {(ch.allergies || ch.dislikedFoods || ch.foodNote) && (
              <View style={styles.tags}>
                {ch.allergies ? <Text style={[styles.tag, { backgroundColor: c.dangerBg, color: c.dangerText }]}>Allergiya: {ch.allergies}</Text> : null}
                {ch.dislikedFoods ? <Text style={[styles.tag, { backgroundColor: c.warningBg, color: c.warningText }]}>Yoqtirmaydi: {ch.dislikedFoods}</Text> : null}
                {ch.foodNote ? <Text style={[styles.tag, { backgroundColor: c.infoBg, color: c.infoText }]}>{ch.foodNote}</Text> : null}
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      <AdmitChildModal
        visible={admitOpen}
        groups={groupsQuery.data || []}
        onCreated={invalidate}
        onClose={() => {
          setAdmitOpen(false);
          if (admit) router.setParams({ admit: undefined });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  topActions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, alignItems: 'center' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 42, borderRadius: radius.md, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: typography.sm },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontSize: typography.sm, fontWeight: '700' },
  meta: { fontSize: 11, marginTop: 2 },
  iconCol: { flexDirection: 'row', gap: 6 },
  miniBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 },
  tag: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
});
