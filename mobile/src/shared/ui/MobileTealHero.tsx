import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Wallet } from 'lucide-react-native';
import { useThemeColors } from '../theme/useThemeStore';

export interface HeroActionItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  highlighted?: boolean;
}

interface MobileTealHeroProps {
  title: string;
  subtitle: string;
  pillText?: string;
  actions?: HeroActionItem[];
  children?: React.ReactNode;
}

export const MobileTealHero: React.FC<MobileTealHeroProps> = ({
  title,
  subtitle,
  pillText,
  actions,
  children,
}) => {
  const c = useThemeColors();
  const g1 = c.isDark ? '#0F766E' : '#0D9488';
  const g2 = c.isDark ? '#115E59' : '#0F766E';
  const g3 = c.isDark ? '#134E4A' : '#115E59';
  const hasActions = Boolean(actions && actions.length > 0);

  return (
    <View style={styles.container}>
      <View style={[styles.heroCard, { paddingBottom: hasActions ? 44 : 18 }]}>
        <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="heroGrad" x1="0.1" y1="0" x2="0.9" y2="1">
              <Stop offset="0" stopColor={g1} />
              <Stop offset="0.6" stopColor={g2} />
              <Stop offset="1" stopColor={g3} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#heroGrad)" />
        </Svg>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {pillText ? (
          <View style={styles.revenuePill}>
            <Wallet size={15} color="#FFFFFF" />
            <Text style={styles.revenueText}>{pillText}</Text>
          </View>
        ) : null}

        {children}
      </View>

      {hasActions && actions ? (
        <View
          style={[
            styles.floatingWrap,
            {
              backgroundColor: c.surface,
              borderColor: c.borderLight,
              shadowColor: c.shadow,
            },
          ]}
        >
          {actions.slice(0, 3).map((act, idx) => {
            const isPrimary = act.highlighted ?? idx === 0;
            return (
              <TouchableOpacity
                key={act.key}
                activeOpacity={0.78}
                onPress={act.onPress}
                style={[
                  styles.actionBtn,
                  isPrimary
                    ? { backgroundColor: c.primarySoft, borderColor: c.primaryBorder }
                    : { backgroundColor: c.subtle, borderColor: c.borderSubtle },
                ]}
              >
                <View style={styles.iconSlot}>{act.icon}</View>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.actionLabel,
                    { color: isPrimary ? c.primaryDark : c.textPrimary },
                  ]}
                >
                  {act.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  heroCard: {
    paddingTop: 6,
    paddingHorizontal: 14,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    overflow: 'hidden',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
    lineHeight: 18,
  },
  revenuePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 78, 70, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  revenueText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  floatingWrap: {
    marginTop: -30,
    marginHorizontal: 12,
    padding: 8,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  iconSlot: {
    flexShrink: 0,
  },
  actionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 14,
    textAlign: 'center',
    flexShrink: 1,
  },
});
