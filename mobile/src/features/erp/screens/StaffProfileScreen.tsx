import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Settings, Server, LogOut, School, ArrowLeftCircle } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import {
  useAuthStore,
  ROLE_LABELS_UZ,
  getDefaultRouteForRole,
} from '../../../shared/store/useAuthStore';
import { Avatar } from '../../../shared/ui/Avatar';
import { TelegramConnectCard } from '../../../shared/ui/TelegramConnectCard';
import { ProfileSettingsModal } from '../../../shared/ui/ProfileSettingsModal';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ServerConfigModal } from '../../auth/components/ServerConfigModal';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';

export const StaffProfileScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const { user, role, superadminSession, exitImpersonation, logout } = useAuthStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);

  const handleExitImpersonation = async () => {
    await exitImpersonation();
    router.replace(getDefaultRouteForRole('superadmin') as any);
  };

  const handleLogout = () => {
    Alert.alert('Profildan chiqish', 'Haqiqatan ham tizimdan chiqmoqchimisiz?', [
      { text: 'Bekor', style: 'cancel' },
      {
        text: 'Chiqish',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="Xodim kabineti"
          subtitle="Shaxsiy ma’lumotlar va sozlamalar"
          rightAction={<NotificationBellButton />}
        />

        <View style={[styles.userCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <Avatar name={user?.fullName || 'X'} avatarUrl={user?.avatarUrl} size={62} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: c.textPrimary }]}>{user?.fullName}</Text>
            <Text style={[styles.userPhone, { color: c.textSecondary }]}>
              {user?.username ? `@${user.username} • ` : ''}{user?.phone}
            </Text>
            <View style={[styles.badge, { backgroundColor: c.primarySoft }]}>
              <Text style={[styles.badgeText, { color: c.primaryDark }]}>
                {ROLE_LABELS_UZ[role || 'teacher'] || user?.rawRole}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setProfileOpen(true)} style={[styles.editBtn, { backgroundColor: c.primarySoft }]}>
            <Settings size={18} color={c.primary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.cardHeader}>
            <School size={17} color={c.primary} />
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Tashkilot va filial</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: c.textSecondary }]}>Bog‘cha:</Text>
            <Text style={[styles.val, { color: c.textPrimary }]}>{user?.tenantName || 'Bolajon ERP'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.label, { color: c.textSecondary }]}>Filial:</Text>
            <Text style={[styles.val, { color: c.textPrimary }]}>{user?.branchName || 'Asosiy filial'}</Text>
          </View>
        </View>

        <TelegramConnectCard />

        {superadminSession && (
          <Button
            title="Superadmin kabinetiga qaytish"
            variant="outline"
            icon={<ArrowLeftCircle size={16} color={c.primary} />}
            onPress={handleExitImpersonation}
            style={{ marginBottom: spacing.sm }}
          />
        )}

        <View style={styles.footerBtns}>
          <Button
            title="Server manzili"
            variant="secondary"
            icon={<Server size={16} color={c.textPrimary} />}
            onPress={() => setServerOpen(true)}
            style={{ flex: 1 }}
          />
          <Button
            title="Chiqish"
            variant="danger"
            icon={<LogOut size={16} color="#FFF" />}
            onPress={handleLogout}
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>

      <ProfileSettingsModal visible={profileOpen} onClose={() => setProfileOpen(false)} />
      <ServerConfigModal visible={serverOpen} onClose={() => setServerOpen(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.xl, borderWidth: 1, marginBottom: spacing.md },
  userName: { fontSize: typography.base, fontWeight: '800' },
  userPhone: { fontSize: typography.xs, marginTop: 2 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, marginTop: 6 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  editBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: typography.xs },
  val: { fontSize: typography.xs, fontWeight: '700' },
  footerBtns: { flexDirection: 'row', gap: spacing.sm },
});
