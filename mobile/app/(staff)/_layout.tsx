import React from 'react';
import { Tabs } from 'expo-router';
import {
  LayoutDashboard,
  CheckSquare,
  Wallet,
  Users,
  Stethoscope,
  Utensils,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography } from '../../src/shared/theme/tokens';
import { useThemeColors } from '../../src/shared/theme/useThemeStore';
import { useAuthStore, normalizeRole } from '../../src/shared/store/useAuthStore';

export default function StaffTabLayout() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const rawRole = useAuthStore((s) => s.role);
  const role = normalizeRole(rawRole);

  const isDirector = role === 'director';
  const isAccountant = role === 'accountant';
  const isTeacher = role === 'teacher';
  const isNurse = role === 'nurse';
  const isChef = role === 'chef';
  const isGuard = role === 'guard';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopWidth: 1,
          borderTopColor: c.borderLight,
          height: 58 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: typography.xs, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Boshqaruv',
          href: isDirector || isAccountant ? undefined : null,
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Davomat',
          href: isDirector || isTeacher || isNurse || isGuard ? undefined : null,
          tabBarIcon: ({ color, size }) => <CheckSquare size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="medical"
        options={{
          title: 'Tibbiyot',
          href: isNurse ? undefined : null,
          tabBarIcon: ({ color, size }) => <Stethoscope size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Moliya',
          href: isDirector || isAccountant ? undefined : null,
          tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="children"
        options={{
          title: 'Bolalar',
          href: isTeacher || isChef ? undefined : null,
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="warehouse"
        options={{
          title: 'Menyu',
          href: isAccountant || isTeacher || isNurse || isChef ? undefined : null,
          tabBarIcon: ({ color, size }) => <Utensils size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="pickups"
        options={{
          title: 'Darvoza',
          href: isGuard ? undefined : null,
          tabBarIcon: ({ color, size }) => <ShieldCheck size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="manage"
        options={{
          title: 'Boshqarish',
          href: isDirector ? undefined : null,
          tabBarIcon: ({ color, size }) => <SlidersHorizontal size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
