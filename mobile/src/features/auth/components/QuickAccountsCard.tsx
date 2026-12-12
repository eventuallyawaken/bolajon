import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Baby, UserCheck, Shield, Wallet, Stethoscope, ChefHat, KeyRound } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import type { UserRole } from '../../../shared/store/useAuthStore';

interface QuickAccountsCardProps {
  useMock: boolean;
  onSelect: (role: UserRole, identifier: string) => void;
}

const ACCOUNTS: {
  role: UserRole;
  label: string;
  identifier: string;
  sub: string;
  mockOnly?: boolean;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { role: 'parent', label: 'Ota-ona', identifier: '+998 90 777 88 99', sub: 'Shavkat Rahimov', Icon: Baby },
  { role: 'teacher', label: 'Tarbiyachi', identifier: '+998 90 234 11 22', sub: 'Zilola Rahimova', Icon: UserCheck },
  { role: 'director', label: 'Direktor', identifier: '+998 90 123 45 66', sub: 'Dilnoza Murodova', Icon: Shield },
  { role: 'accountant', label: 'Hisobchi', identifier: '+998 93 456 33 44', sub: 'Nodira Aliyeva', Icon: Wallet },
  { role: 'nurse', label: 'Hamshira', identifier: '+998 97 567 44 55', sub: 'Feruza Karimova', Icon: Stethoscope },
  { role: 'superadmin', label: 'Superadmin', identifier: '+998 90 000 00 01', sub: 'Bobur Alimov', Icon: Shield },
  { role: 'chef', label: 'Bosh oshpaz', identifier: 'oshpaz', sub: 'Oshxona & Ombor', mockOnly: true, Icon: ChefHat },
  { role: 'guard', label: 'Qo‘riqchi', identifier: 'qorovul', sub: 'Darvoza & Olib ketish', mockOnly: true, Icon: KeyRound },
];

export const QuickAccountsCard: React.FC<QuickAccountsCardProps> = ({ useMock, onSelect }) => {
  const c = useThemeColors();
  const visibleAccounts = useMock ? ACCOUNTS : ACCOUNTS.filter((a) => !a.mockOnly);

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: c.textMuted }]}>
        {useMock
          ? 'Tezkor sinov hisoblari (Offline demo — 1 bosishda kirish):'
          : 'Tezkor to‘ldirish (Jonli server hisoblari):'}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {visibleAccounts.map((acc) => {
          const IconComp = acc.Icon;
          return (
            <TouchableOpacity
              key={acc.role}
              style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}
              onPress={() => onSelect(acc.role, acc.identifier)}
              activeOpacity={0.75}
            >
              <View style={[styles.iconBox, { backgroundColor: c.primarySoft }]}>
                <IconComp size={18} color={c.primary} />
              </View>
              <Text style={[styles.roleTitle, { color: c.textPrimary }]}>{acc.label}</Text>
              <Text style={[styles.subText, { color: c.textSecondary }]} numberOfLines={1}>
                {acc.sub}
              </Text>
              <Text style={[styles.actionText, { color: c.primary }]}>
                {useMock ? 'Kirish →' : acc.identifier}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {!useMock && (
        <Text style={[styles.hintText, { color: c.textMuted }]}>
          Standart demo parol: Password123! (yoki o‘zingiz yaratgan login/parol)
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginTop: spacing.xs },
  title: { fontSize: typography.xs, fontWeight: '600', marginBottom: spacing.sm, textAlign: 'center' },
  row: { gap: spacing.sm, paddingBottom: 4 },
  card: { width: 148, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  iconBox: { width: 34, height: 34, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  roleTitle: { fontSize: typography.sm, fontWeight: '700' },
  subText: { fontSize: 11, marginTop: 2 },
  actionText: { fontSize: 11, fontWeight: '700', marginTop: spacing.xs },
  hintText: { fontSize: 11, textAlign: 'center', marginTop: spacing.xs },
});
