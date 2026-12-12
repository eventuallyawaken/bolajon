import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useThemeColors } from '../../src/shared/theme/useThemeStore';
import { useAuthStore } from '../../src/shared/store/useAuthStore';
import { MobileBottomBar } from '../../src/shared/ui/MobileBottomBar';
import { buildParentBottomNav } from '../../src/shared/navigation/roleNavConfig';

export default function ParentTabLayout() {
  const router = useRouter();
  const c = useThemeColors();
  const logout = useAuthStore((s) => s.logout);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state }) => {
        const activeRoute = state.routes[state.index]?.name || 'home';
        const nav = buildParentBottomNav(activeRoute, (path) => router.push(path as any), c);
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
      <Tabs.Screen name="home" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="cameras" />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="payments" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
