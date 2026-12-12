import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, LogOut, Server, ArrowLeftCircle, ChevronRight } from 'lucide-react-native';
import { radius, spacing, typography } from '../theme/tokens';
import { useThemeColors } from '../theme/useThemeStore';
import { useAuthStore, ROLE_LABELS_UZ } from '../store/useAuthStore';
import { Avatar } from './Avatar';
import { ThemeToggle } from './ThemeToggle';
import { ServerConfigModal } from '../../features/auth/components/ServerConfigModal';

export interface MobileMenuItem {
  key: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  active?: boolean;
  onPress: () => void;
}

interface MobileMenuModalProps {
  visible: boolean;
  onClose: () => void;
  items: MobileMenuItem[];
  onLogout: () => void;
}

export const MobileMenuModal: React.FC<MobileMenuModalProps> = ({
  visible,
  onClose,
  items,
  onLogout,
}) => {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { user, role, superadminSession, exitImpersonation } = useAuthStore();
  const [serverOpen, setServerOpen] = useState(false);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdropWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: c.surface,
              borderColor: c.borderLight,
              paddingTop: Math.max(insets.top, 14),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={[styles.profileHead, { borderBottomColor: c.borderSubtle }]}>
            <Avatar name={user?.fullName || 'Bolajon'} avatarUrl={user?.avatarUrl} size={46} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.userName, { color: c.textPrimary }]} numberOfLines={1}>
                {user?.fullName || 'Foydalanuvchi'}
              </Text>
              <Text style={[styles.userRole, { color: c.primaryDark }]} numberOfLines={1}>
                {role ? ROLE_LABELS_UZ[role] : ''} {user?.tenantName ? `• ${user.tenantName}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: c.subtle }]}
            >
              <X size={18} color={c.textSecondary} />
            </TouchableOpacity>
          </View>

          {superadminSession ? (
            <TouchableOpacity
              onPress={async () => {
                await exitImpersonation();
                onClose();
              }}
              style={[styles.impBtn, { backgroundColor: c.warningBg, borderColor: c.warning }]}
            >
              <ArrowLeftCircle size={16} color={c.warningText} />
              <Text style={[styles.impText, { color: c.warningText }]}>
                Superadmin kabinetiga qaytish
              </Text>
            </TouchableOpacity>
          ) : null}

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  item.onPress();
                }}
                style={[
                  styles.menuRow,
                  item.active
                    ? { backgroundColor: c.primarySoft, borderColor: c.primaryBorder }
                    : { backgroundColor: 'transparent', borderColor: 'transparent' },
                ]}
              >
                <View
                  style={[
                    styles.menuIconBox,
                    { backgroundColor: item.active ? c.surface : c.subtle },
                  ]}
                >
                  {item.icon}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={[
                      styles.menuLabel,
                      { color: item.active ? c.primaryDark : c.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {item.subtitle ? (
                    <Text style={[styles.menuSub, { color: c.textMuted }]} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
                <ChevronRight size={16} color={item.active ? c.primary : c.textMuted} />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: c.borderSubtle }]}>
            <View style={[styles.toolsRow, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}>
              <Text style={[styles.toolLabel, { color: c.textSecondary }]}>Tungi / Kunduzgi rejim</Text>
              <ThemeToggle />
            </View>

            <View style={styles.footerBtns}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setServerOpen(true)}
                style={[styles.footerAction, { backgroundColor: c.subtle, borderColor: c.borderLight }]}
              >
                <Server size={15} color={c.textSecondary} />
                <Text style={[styles.footerActionText, { color: c.textSecondary }]}>Server</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onLogout();
                }}
                style={[styles.footerAction, { backgroundColor: c.dangerBg, borderColor: c.danger }]}
              >
                <LogOut size={15} color={c.dangerText} />
                <Text style={[styles.footerActionText, { color: c.dangerText }]}>Chiqish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <ServerConfigModal visible={serverOpen} onClose={() => setServerOpen(false)} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdropWrap: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    width: '84%',
    maxWidth: 330,
    height: '100%',
    borderLeftWidth: 1,
    paddingHorizontal: 14,
  },
  profileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  userName: {
    fontSize: typography.base,
    fontWeight: '800',
  },
  userRole: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  impBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  impText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    flex: 1,
    marginVertical: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: 4,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  menuSub: {
    fontSize: 11,
    marginTop: 1,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  toolLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  footerAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  footerActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
