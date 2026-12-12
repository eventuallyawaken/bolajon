import React from 'react';
import {
  Home,
  CalendarCheck,
  CreditCard,
  Plus,
  Video,
  Users,
  SlidersHorizontal,
  Utensils,
  Stethoscope,
  ShieldCheck,
  Baby,
  User,
  Wallet,
} from 'lucide-react-native';
import type { UserRole } from '../store/useAuthStore';
import type { ThemeColors } from '../theme/tokens';
import type { MobileBottomSlot, MobileCenterFabConfig } from '../ui/MobileBottomBar';
import type { MobileMenuItem } from '../ui/MobileMenuModal';

interface NavResult {
  leftSlots: [MobileBottomSlot, MobileBottomSlot];
  centerAction: MobileCenterFabConfig;
  rightSlot: MobileBottomSlot;
  menuItems: MobileMenuItem[];
  menuActive: boolean;
}

export function buildStaffBottomNav(
  role: UserRole,
  activeRoute: string,
  navigate: (path: string) => void,
  c: ThemeColors
): NavResult {
  const icon = (Comp: React.ComponentType<{ size?: number; color?: string }>, color: string) => (
    <Comp size={20} color={color} />
  );

  const slot = (
    key: string,
    label: string,
    path: string,
    Comp: React.ComponentType<{ size?: number; color?: string }>,
    matchRoutes: string[] = [key]
  ): MobileBottomSlot => ({
    key,
    label,
    active: matchRoutes.includes(activeRoute),
    renderIcon: (color) => icon(Comp, color),
    onPress: () => navigate(path),
  });

  if (role === 'accountant') {
    const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
      slot('dashboard', 'Asosiy', '/(staff)/dashboard', Home),
      slot('finance', 'To‘lovlar', '/(staff)/finance', CreditCard),
    ];
    const centerAction: MobileCenterFabConfig = {
      label: 'Xarajatlar',
      renderIcon: (color) => <Wallet size={24} color={color} />,
      onPress: () => navigate('/(staff)/finance?tab=expenses'),
    };
    const rightSlot = slot('warehouse', 'Ombor', '/(staff)/warehouse', Utensils);
    const menuItems: MobileMenuItem[] = [
      { key: 'dashboard', label: 'Asosiy', icon: icon(Home, c.primary), active: activeRoute === 'dashboard', onPress: () => navigate('/(staff)/dashboard') },
      { key: 'finance', label: 'To‘lovlar & Xarajatlar', icon: icon(CreditCard, c.primary), active: activeRoute === 'finance', onPress: () => navigate('/(staff)/finance') },
      { key: 'warehouse', label: 'Ombor & Menyu', icon: icon(Utensils, c.primary), active: activeRoute === 'warehouse', onPress: () => navigate('/(staff)/warehouse') },
      { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
    ];
    return { leftSlots, centerAction, rightSlot, menuItems, menuActive: activeRoute === 'profile' };
  }

  if (role === 'teacher') {
    const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
      slot('children', 'Bolalar', '/(staff)/children', Baby),
      slot('attendance', 'Davomat', '/(staff)/attendance', CalendarCheck),
    ];
    const centerAction: MobileCenterFabConfig = {
      label: 'Bola qabuli',
      renderIcon: (color) => <Plus size={26} color={color} strokeWidth={2.5} />,
      onPress: () => navigate('/(staff)/children?admit=1'),
    };
    const rightSlot = slot('warehouse', 'Menyu', '/(staff)/warehouse', Utensils);
    const menuItems: MobileMenuItem[] = [
      { key: 'children', label: 'Bolalar ro‘yxati', icon: icon(Baby, c.primary), active: activeRoute === 'children', onPress: () => navigate('/(staff)/children') },
      { key: 'attendance', label: 'Davomat', icon: icon(CalendarCheck, c.primary), active: activeRoute === 'attendance', onPress: () => navigate('/(staff)/attendance') },
      { key: 'warehouse', label: 'Kunlik menyu', icon: icon(Utensils, c.primary), active: activeRoute === 'warehouse', onPress: () => navigate('/(staff)/warehouse') },
      { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
    ];
    return { leftSlots, centerAction, rightSlot, menuItems, menuActive: activeRoute === 'profile' };
  }

  if (role === 'nurse') {
    const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
      slot('attendance', 'Davomat', '/(staff)/attendance', CalendarCheck),
      slot('children', 'Bolalar', '/(staff)/children', Baby),
    ];
    const centerAction: MobileCenterFabConfig = {
      label: 'Tibbiyot',
      renderIcon: (color) => <Stethoscope size={24} color={color} />,
      onPress: () => navigate('/(staff)/medical'),
    };
    const rightSlot = slot('warehouse', 'Menyu', '/(staff)/warehouse', Utensils);
    const menuItems: MobileMenuItem[] = [
      { key: 'medical', label: 'Tibbiyot jurnali', icon: icon(Stethoscope, c.primary), active: activeRoute === 'medical', onPress: () => navigate('/(staff)/medical') },
      { key: 'attendance', label: 'Davomat', icon: icon(CalendarCheck, c.primary), active: activeRoute === 'attendance', onPress: () => navigate('/(staff)/attendance') },
      { key: 'children', label: 'Bolalar', icon: icon(Baby, c.primary), active: activeRoute === 'children', onPress: () => navigate('/(staff)/children') },
      { key: 'warehouse', label: 'Kunlik menyu', icon: icon(Utensils, c.primary), active: activeRoute === 'warehouse', onPress: () => navigate('/(staff)/warehouse') },
      { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
    ];
    return { leftSlots, centerAction, rightSlot, menuItems, menuActive: ['medical', 'profile'].includes(activeRoute) };
  }

  if (role === 'chef') {
    const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
      slot('warehouse', 'Ombor', '/(staff)/warehouse', Utensils),
      slot('children', 'Bolalar', '/(staff)/children', Baby),
    ];
    const centerAction: MobileCenterFabConfig = {
      label: 'Menyu & Ombor',
      renderIcon: (color) => <Utensils size={24} color={color} />,
      onPress: () => navigate('/(staff)/warehouse'),
    };
    const rightSlot = slot('profile', 'Profil', '/(staff)/profile', User);
    const menuItems: MobileMenuItem[] = [
      { key: 'warehouse', label: 'Ombor & Menyu', icon: icon(Utensils, c.primary), active: activeRoute === 'warehouse', onPress: () => navigate('/(staff)/warehouse') },
      { key: 'children', label: 'Bolalar (Allergiya)', icon: icon(Baby, c.primary), active: activeRoute === 'children', onPress: () => navigate('/(staff)/children') },
      { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
    ];
    return { leftSlots, centerAction, rightSlot, menuItems, menuActive: false };
  }

  if (role === 'guard') {
    const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
      slot('pickups', 'Darvoza', '/(staff)/pickups', ShieldCheck),
      slot('attendance', 'Davomat', '/(staff)/attendance', CalendarCheck),
    ];
    const centerAction: MobileCenterFabConfig = {
      label: 'Darvoza',
      renderIcon: (color) => <ShieldCheck size={24} color={color} />,
      onPress: () => navigate('/(staff)/pickups'),
    };
    const rightSlot = slot('profile', 'Profil', '/(staff)/profile', User);
    const menuItems: MobileMenuItem[] = [
      { key: 'pickups', label: 'Darvoza & Olib ketish', icon: icon(ShieldCheck, c.primary), active: activeRoute === 'pickups', onPress: () => navigate('/(staff)/pickups') },
      { key: 'attendance', label: 'Davomat', icon: icon(CalendarCheck, c.primary), active: activeRoute === 'attendance', onPress: () => navigate('/(staff)/attendance') },
      { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
    ];
    return { leftSlots, centerAction, rightSlot, menuItems, menuActive: false };
  }

  // Director (default)
  const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
    slot('dashboard', 'Asosiy', '/(staff)/dashboard', Home),
    slot('attendance', 'Davomat', '/(staff)/attendance', CalendarCheck),
  ];
  const centerAction: MobileCenterFabConfig = {
    label: 'Bola qabuli',
    renderIcon: (color) => <Plus size={26} color={color} strokeWidth={2.5} />,
    onPress: () => navigate('/(staff)/children?admit=1'),
  };
  const rightSlot = slot('finance', 'To‘lovlar', '/(staff)/finance', CreditCard);
  const menuItems: MobileMenuItem[] = [
    { key: 'dashboard', label: 'Asosiy', icon: icon(Home, c.primary), active: activeRoute === 'dashboard', onPress: () => navigate('/(staff)/dashboard') },
    { key: 'cameras', label: 'Jonli Kameralar', subtitle: 'Qo‘shish, o‘chirish va ko‘rish', icon: icon(Video, c.primary), active: activeRoute === 'cameras', onPress: () => navigate('/(staff)/cameras') },
    { key: 'children', label: 'Bolalar ro‘yxati', icon: icon(Baby, c.primary), active: activeRoute === 'children', onPress: () => navigate('/(staff)/children') },
    { key: 'attendance', label: 'Davomat', icon: icon(CalendarCheck, c.primary), active: activeRoute === 'attendance', onPress: () => navigate('/(staff)/attendance') },
    { key: 'finance', label: 'To‘lovlar & Xarajatlar', icon: icon(CreditCard, c.primary), active: activeRoute === 'finance', onPress: () => navigate('/(staff)/finance') },
    { key: 'manage', label: 'Xodimlar, Guruhlar, Filiallar', icon: icon(Users, c.primary), active: activeRoute === 'manage', onPress: () => navigate('/(staff)/manage') },
    { key: 'warehouse', label: 'Ombor & Menyu', icon: icon(Utensils, c.primary), active: activeRoute === 'warehouse', onPress: () => navigate('/(staff)/warehouse') },
    { key: 'medical', label: 'Tibbiyot', icon: icon(Stethoscope, c.primary), active: activeRoute === 'medical', onPress: () => navigate('/(staff)/medical') },
    { key: 'pickups', label: 'Darvoza (Pickups)', icon: icon(ShieldCheck, c.primary), active: activeRoute === 'pickups', onPress: () => navigate('/(staff)/pickups') },
    { key: 'settings', label: 'Sozlamalar', icon: icon(SlidersHorizontal, c.primary), active: false, onPress: () => navigate('/(staff)/manage?tab=settings') },
    { key: 'profile', label: 'Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(staff)/profile') },
  ];
  const menuActive = ['cameras', 'children', 'manage', 'warehouse', 'medical', 'pickups', 'profile'].includes(activeRoute);
  return { leftSlots, centerAction, rightSlot, menuItems, menuActive };
}

export function buildParentBottomNav(
  activeRoute: string,
  navigate: (path: string) => void,
  c: ThemeColors
): NavResult {
  const icon = (Comp: React.ComponentType<{ size?: number; color?: string }>, color: string) => (
    <Comp size={20} color={color} />
  );
  const leftSlots: [MobileBottomSlot, MobileBottomSlot] = [
    { key: 'home', label: 'Asosiy', active: activeRoute === 'home', renderIcon: (cl) => icon(Home, cl), onPress: () => navigate('/(parent)/home') },
    { key: 'attendance', label: 'Davomat', active: activeRoute === 'attendance', renderIcon: (cl) => icon(CalendarCheck, cl), onPress: () => navigate('/(parent)/attendance') },
  ];
  const centerAction: MobileCenterFabConfig = {
    label: 'Kameralar',
    renderIcon: (color) => <Video size={24} color={color} />,
    onPress: () => navigate('/(parent)/cameras'),
  };
  const rightSlot: MobileBottomSlot = {
    key: 'payments',
    label: 'To‘lovlar',
    active: activeRoute === 'payments',
    renderIcon: (cl) => icon(CreditCard, cl),
    onPress: () => navigate('/(parent)/payments'),
  };
  const menuItems: MobileMenuItem[] = [
    { key: 'home', label: 'Ota-ona kabineti', icon: icon(Home, c.primary), active: activeRoute === 'home', onPress: () => navigate('/(parent)/home') },
    { key: 'cameras', label: 'Jonli Kameralar', subtitle: 'Guruh kamerasini kuzatish', icon: icon(Video, c.primary), active: activeRoute === 'cameras', onPress: () => navigate('/(parent)/cameras') },
    { key: 'attendance', label: 'Davomat tarixi', icon: icon(CalendarCheck, c.primary), active: activeRoute === 'attendance', onPress: () => navigate('/(parent)/attendance') },
    { key: 'menu', label: 'Kunlik ovqat menyusi', icon: icon(Utensils, c.primary), active: activeRoute === 'menu', onPress: () => navigate('/(parent)/menu') },
    { key: 'payments', label: 'To‘lovlar & Kvitansiyalar', icon: icon(CreditCard, c.primary), active: activeRoute === 'payments', onPress: () => navigate('/(parent)/payments') },
    { key: 'profile', label: 'Farzand va Profil', icon: icon(User, c.primary), active: activeRoute === 'profile', onPress: () => navigate('/(parent)/profile') },
  ];
  return {
    leftSlots,
    centerAction,
    rightSlot,
    menuItems,
    menuActive: ['menu', 'profile'].includes(activeRoute),
  };
}
