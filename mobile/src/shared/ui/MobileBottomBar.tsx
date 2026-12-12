import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { Menu } from 'lucide-react-native';
import { useThemeColors } from '../theme/useThemeStore';
import { MobileMenuModal, type MobileMenuItem } from './MobileMenuModal';

export interface MobileBottomSlot {
  key: string;
  label: string;
  active: boolean;
  badge?: number;
  renderIcon: (color: string) => React.ReactNode;
  onPress: () => void;
}

export interface MobileCenterFabConfig {
  label: string;
  renderIcon: (color: string) => React.ReactNode;
  onPress: () => void;
}

interface MobileBottomBarProps {
  leftSlots: [MobileBottomSlot, MobileBottomSlot];
  centerAction: MobileCenterFabConfig;
  rightSlot: MobileBottomSlot;
  menuItems: MobileMenuItem[];
  menuActive?: boolean;
  onLogout: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  leftSlots,
  centerAction,
  rightSlot,
  menuItems,
  menuActive = false,
  onLogout,
}) => {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const renderSlot = (slot: MobileBottomSlot) => {
    const color = slot.active ? c.primary : c.textMuted;
    return (
      <TouchableOpacity
        key={slot.key}
        activeOpacity={0.75}
        onPress={slot.onPress}
        style={styles.slot}
      >
        <View style={[styles.indicator, slot.active && { backgroundColor: c.primary }]} />
        <View style={styles.iconWrap}>
          {slot.renderIcon(color)}
          {slot.badge && slot.badge > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{slot.badge > 9 ? '9+' : slot.badge}</Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} style={[styles.label, { color }]}>
          {slot.label}
        </Text>
      </TouchableOpacity>
    );
  };

  const menuColor = menuOpen || menuActive ? c.primary : c.textMuted;

  return (
    <>
      <View style={[styles.outerWrap, { paddingBottom: Math.max(insets.bottom, 4), backgroundColor: c.surface, borderTopColor: c.borderLight }]}>
        <View style={styles.row}>
          {renderSlot(leftSlots[0])}
          {renderSlot(leftSlots[1])}

          <View style={styles.fabSlot}>
            <TouchableOpacity
              activeOpacity={0.85}
              accessibilityLabel={centerAction.label}
              onPress={centerAction.onPress}
              style={[
                styles.fabBtn,
                {
                  borderColor: c.surface,
                  shadowColor: c.primary,
                },
              ]}
            >
              <Svg style={StyleSheet.absoluteFill} viewBox="0 0 56 56">
                <Defs>
                  <LinearGradient id="fabGrad" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#10B981" />
                    <Stop offset="1" stopColor="#0D9488" />
                  </LinearGradient>
                </Defs>
                <Circle cx={28} cy={28} r={28} fill="url(#fabGrad)" />
              </Svg>
              {centerAction.renderIcon('#FFFFFF')}
            </TouchableOpacity>
          </View>

          {renderSlot(rightSlot)}

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setMenuOpen(true)}
            style={styles.slot}
          >
            <View style={[styles.indicator, (menuOpen || menuActive) && { backgroundColor: c.primary }]} />
            <View style={styles.iconWrap}>
              <Menu size={21} color={menuColor} />
            </View>
            <Text numberOfLines={1} style={[styles.label, { color: menuColor }]}>
              Menyu
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <MobileMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={menuItems}
        onLogout={onLogout}
      />
    </>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    borderTopWidth: 1,
    paddingHorizontal: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 10,
    overflow: 'visible',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 60,
    overflow: 'visible',
  },
  slot: {
    flex: 1,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    gap: 3,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 30,
    height: 3,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: 'transparent',
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -7,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  fabSlot: {
    flex: 1,
    height: 60,
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'visible',
  },
  fabBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 8,
  },
});
