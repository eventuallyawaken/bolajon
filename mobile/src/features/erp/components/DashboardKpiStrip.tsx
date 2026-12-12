import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeColors } from '../../../shared/theme/useThemeStore';

export interface StripKpiItem {
  id: string;
  label: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  valueColor?: string;
}

interface DashboardKpiStripProps {
  items: StripKpiItem[];
  columns?: 3 | 2;
}

export const DashboardKpiStrip: React.FC<DashboardKpiStripProps> = ({
  items,
  columns = 3,
}) => {
  const c = useThemeColors();

  if (columns === 3) {
    const visible = items.slice(0, 3);
    return (
      <View
        style={[
          styles.stripCard,
          { backgroundColor: c.surface, borderColor: c.borderLight, shadowColor: c.shadow },
        ]}
      >
        <View style={styles.row3}>
          {visible.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.cell3,
                idx < visible.length - 1 && { borderRightWidth: 1, borderRightColor: c.borderSubtle },
              ]}
            >
              <View style={styles.top3}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[styles.val3, { color: item.valueColor || c.textPrimary }]}
                >
                  {item.value}
                </Text>
                <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                  {item.icon}
                </View>
              </View>
              <Text numberOfLines={1} style={[styles.label, { color: c.textSecondary }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.stripCard,
        { backgroundColor: c.surface, borderColor: c.borderLight, shadowColor: c.shadow },
      ]}
    >
      <View style={styles.grid2}>
        {items.slice(0, 4).map((item, idx) => {
          const isLeft = idx % 2 === 0;
          const isTop = idx < 2;
          return (
            <View
              key={item.id}
              style={[
                styles.cell2,
                isLeft && { borderRightWidth: 1, borderRightColor: c.borderSubtle },
                isTop && items.length > 2 && { borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
              ]}
            >
              <View style={styles.top3}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[styles.val2, { color: item.valueColor || c.textPrimary }]}
                >
                  {item.value}
                </Text>
                <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                  {item.icon}
                </View>
              </View>
              <Text numberOfLines={1} style={[styles.label, { color: c.textSecondary }]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stripCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  row3: {
    flexDirection: 'row',
  },
  cell3: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 13,
    gap: 6,
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell2: {
    width: '50%',
    paddingHorizontal: 12,
    paddingVertical: 13,
    gap: 5,
  },
  top3: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  val3: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  val2: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
