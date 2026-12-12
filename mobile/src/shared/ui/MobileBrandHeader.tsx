import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle, Path, Polygon, Polyline } from 'react-native-svg';
import { useThemeColors } from '../theme/useThemeStore';
import { useAuthStore, getDefaultRouteForRole } from '../store/useAuthStore';
import { NotificationBellButton } from './NotificationBellButton';
import { Avatar } from './Avatar';

interface MobileBrandHeaderProps {
  title?: string;
  subtitle?: string;
  variant?: 'erp' | 'parent' | 'superadmin';
  profileRoute?: string;
  homeRoute?: string;
  rightExtra?: React.ReactNode;
  seamlessBottom?: boolean;
}

export const MobileBrandHeader: React.FC<MobileBrandHeaderProps> = ({
  title = 'Bolajon',
  subtitle = 'KINDERGARTEN ERP',
  variant = 'erp',
  profileRoute,
  homeRoute,
  rightExtra,
  seamlessBottom = false,
}) => {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);

  const gradStart = c.isDark ? '#0F766E' : '#0D9488';
  const gradEnd = c.isDark ? '#115E59' : '#0E7D74';
  const targetHome = homeRoute || getDefaultRouteForRole(role);
  const targetProfile =
    profileRoute || (variant === 'parent' ? '/(parent)/profile' : '/(staff)/profile');

  return (
    <View style={[styles.outer, !seamlessBottom && styles.outerShadow, { paddingTop: Math.max(insets.top, 8) }]}>
      <StatusBar barStyle="light-content" />
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="brandHdrGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={gradStart} />
            <Stop offset="1" stopColor={gradEnd} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#brandHdrGrad)" />
      </Svg>

      <View style={styles.row}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.replace(targetHome as any)}
          style={styles.brandBtn}
        >
          <View style={styles.brandMark}>
            {variant === 'superadmin' ? (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Polygon points="12 2 2 7 12 12 22 7 12 2" stroke="#FBBF24" strokeWidth={2.2} strokeLinejoin="round" />
                <Polyline points="2 17 12 22 22 17" stroke="#FBBF24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                <Polyline points="2 12 12 17 22 12" stroke="#FBBF24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            ) : (
              <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                <Circle cx={12} cy={12} r={9} stroke="#FFFFFF" strokeWidth={2.2} />
                <Circle cx={12} cy={12} r={3} stroke="#FFFFFF" strokeWidth={2.2} />
                <Path
                  d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
                  stroke="#FFFFFF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </Svg>
            )}
          </View>
          <View style={styles.brandText}>
            <Text style={styles.brandTitle} numberOfLines={1}>{title}</Text>
            <Text style={styles.brandSub} numberOfLines={1}>{subtitle}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.rightRow}>
          {rightExtra}
          <NotificationBellButton variant="hero" />
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push(targetProfile as any)}
          >
            <Avatar
              name={user?.fullName || 'Bolajon'}
              avatarUrl={user?.avatarUrl}
              size={36}
              bg="rgba(255,255,255,0.22)"
              color="#FFFFFF"
              borderWidth={2}
              borderColor="rgba(255,255,255,0.62)"
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    overflow: 'hidden',
  },
  outerShadow: {
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    flex: 1,
    minWidth: 0,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    lineHeight: 19,
  },
  brandSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
});
