import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useThemeColors } from '../../src/shared/theme/useThemeStore';
import { useAuthStore, normalizeRole } from '../../src/shared/store/useAuthStore';
import { MobileBottomBar } from '../../src/shared/ui/MobileBottomBar';
import { buildStaffBottomNav } from '../../src/shared/navigation/roleNavConfig';

export default function StaffTabLayout() {
  const router = useRouter();
  const c = useThemeColors();
  const { role: rawRole, logout } = useAuthStore();
  const role = normalizeRole(rawRole);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state }) => {
        const activeRoute = state.routes[state.index]?.name || 'dashboard';
        const nav = buildStaffBottomNav(role, activeRoute, (path) => router.push(path as any), c);
        return (
          <MobileBottomBar
            leftSlots={nav.leftSlots}
            centerAction={nav.centerAction}
            rightSlot={nav.rightSlot}
            menuItems={nav.menuItems}
            menuActive={nav.menuActive}
            onLogout={async () => {
              await logout();
              router.replace('/(auth)/login' as any);
            }}
          />
        );
      }}
    >
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="medical" />
      <Tabs.Screen name="finance" />
      <Tabs.Screen name="children" />
      <Tabs.Screen name="warehouse" />
      <Tabs.Screen name="pickups" />
      <Tabs.Screen name="cameras" />
      <Tabs.Screen name="manage" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
