import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Phone, Syringe, Settings, LogOut, Server } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { useParentChildren, useUpdatePreferencesMutation } from '../hooks/useParentQueries';
import { AllergyBanner } from '../components/AllergyBanner';
import { FoodPreferencesModal } from '../components/FoodPreferencesModal';
import { Avatar } from '../../../shared/ui/Avatar';
import { TelegramConnectCard } from '../../../shared/ui/TelegramConnectCard';
import { ProfileSettingsModal } from '../../../shared/ui/ProfileSettingsModal';
import { NotificationBellButton } from '../../../shared/ui/NotificationBellButton';
import { ServerConfigModal } from '../../auth/components/ServerConfigModal';
import { ScreenHeader } from '../../../shared/ui/ScreenHeader';
import { Button } from '../../../shared/ui/Button';

export const ParentProfileScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const { user, activeChildId, logout } = useAuthStore();
  const [profileModal, setProfileModal] = useState(false);
  const [serverModal, setServerModal] = useState(false);
  const [prefsModal, setPrefsModal] = useState(false);

  const childrenQuery = useParentChildren();
  const childrenList = childrenQuery.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];
  const updatePrefsMut = useUpdatePreferencesMutation(selectedChild?.id);

  const handleCall = (phone?: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`);
  };

  const handleLogout = () => {
    Alert.alert('Profildan chiqish', 'Tizimdan chiqmoqchimisiz?', [
      { text: 'Yo‘q', style: 'cancel' },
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
          title="Ota-ona profili"
          subtitle={user?.tenantName || 'Bolajon ERP'}
          rightAction={<NotificationBellButton />}
        />

        <View style={[styles.userCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <Avatar name={user?.fullName || 'O'} avatarUrl={user?.avatarUrl} size={62} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: c.textPrimary }]}>{user?.fullName}</Text>
            <Text style={[styles.userSub, { color: c.textSecondary }]}>
              {user?.username ? `@${user.username} • ` : ''}{user?.phone}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setProfileModal(true)}
            style={[styles.iconBtn, { backgroundColor: c.primarySoft }]}
          >
            <Settings size={18} color={c.primary} />
          </TouchableOpacity>
        </View>

        <TelegramConnectCard />

        {selectedChild && (
          <>
            <AllergyBanner
              allergies={selectedChild.allergies}
              dislikedFoods={selectedChild.dislikedFoods}
              foodNote={selectedChild.foodNote}
              onEdit={() => setPrefsModal(true)}
            />

            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <View style={styles.cardHeader}>
                <Syringe size={17} color={c.primary} />
                <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Emlashlar ({selectedChild.fullName})</Text>
              </View>
              {selectedChild.vaccinations.length === 0 ? (
                <Text style={[styles.empty, { color: c.textMuted }]}>Emlash yozuvlari kiritilmagan</Text>
              ) : (
                selectedChild.vaccinations.map((v, i) => (
                  <View key={i} style={[styles.vacRow, { borderTopColor: c.borderSubtle }]}>
                    <Text style={[styles.vacName, { color: c.textPrimary }]}>{v.name}</Text>
                    <Text style={[styles.vacDate, { color: c.textSecondary }]}>{v.date}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
              <Text style={[styles.cardTitle, { color: c.textPrimary, marginBottom: spacing.sm }]}>Tezkor aloqa</Text>
              <View style={styles.callRow}>
                {selectedChild.teacherPhone ? (
                  <Button
                    title={`Tarbiyachi (${selectedChild.teacherName})`}
                    size="sm"
                    icon={<Phone size={14} color="#FFF" />}
                    onPress={() => handleCall(selectedChild.teacherPhone)}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {selectedChild.emergencyPhone ? (
                  <Button
                    title="Bog‘cha ma’muriyati"
                    size="sm"
                    variant="outline"
                    icon={<Phone size={14} color={c.primary} />}
                    onPress={() => handleCall(selectedChild.emergencyPhone)}
                    style={{ flex: 1 }}
                  />
                ) : null}
              </View>
            </View>
          </>
        )}

        <View style={styles.footerBtns}>
          <Button
            title="Server manzili"
            variant="secondary"
            icon={<Server size={16} color={c.textPrimary} />}
            onPress={() => setServerModal(true)}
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

      <ProfileSettingsModal visible={profileModal} onClose={() => setProfileModal(false)} />
      <ServerConfigModal visible={serverModal} onClose={() => setServerModal(false)} />
      {selectedChild && (
        <FoodPreferencesModal
          visible={prefsModal}
          childName={selectedChild.fullName}
          allergies={selectedChild.allergies}
          dislikedFoods={selectedChild.dislikedFoods}
          foodNote={selectedChild.foodNote}
          loading={updatePrefsMut.isPending}
          onSave={async (input) => { await updatePrefsMut.mutateAsync(input); }}
          onClose={() => setPrefsModal(false)}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.xl, borderWidth: 1, marginBottom: spacing.md },
  userName: { fontSize: typography.base, fontWeight: '800' },
  userSub: { fontSize: typography.xs, marginTop: 2 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm },
  cardTitle: { fontSize: typography.base, fontWeight: '700' },
  empty: { fontSize: typography.xs, fontStyle: 'italic' },
  vacRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1 },
  vacName: { fontSize: typography.xs, fontWeight: '700' },
  vacDate: { fontSize: typography.xs },
  callRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  footerBtns: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
