import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import type { GroupAttendanceRow, RecentPaymentRow } from '../types';

export const GroupAttendanceWidgetCard: React.FC<{ rows: GroupAttendanceRow[] }> = ({ rows }) => {
  const c = useThemeColors();

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={[styles.header, { borderBottomColor: c.borderSubtle }]}>
        <Text style={[styles.title, { color: c.textPrimary }]}>
          Bugungi davomat (Guruhlar kesimida)
        </Text>
      </View>

      {rows.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyText, { color: c.textMuted }]}>Hozircha ma’lumot yo‘q</Text>
        </View>
      ) : (
        rows.map((g, idx) => {
          const pct = Math.max(0, Math.min(100, Math.round(g.percent || 0)));
          const isGood = pct >= 80;
          const isMid = pct >= 40 && pct < 80;
          const badgeBg = isGood ? c.successBg : isMid ? c.infoBg : c.warningBg;
          const badgeTxt = isGood ? c.successText : isMid ? c.infoText : c.warningText;
          const dotColor = isGood ? c.success : isMid ? c.info : c.warning;

          return (
            <View
              key={g.id}
              style={[
                styles.attRow,
                idx < rows.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: c.textPrimary }]} numberOfLines={1}>
                  {g.groupName}
                </Text>
                <Text style={[styles.rowSub, { color: c.textMuted }]} numberOfLines={1}>
                  {g.teacherName ? `${g.teacherName} • ` : ''}
                  {g.presentCount}/{g.totalCount} bola
                </Text>
              </View>

              <View style={[styles.pctPill, { backgroundColor: badgeBg }]}>
                <View style={[styles.dot, { backgroundColor: dotColor }]} />
                <Text style={[styles.pctText, { color: badgeTxt }]}>{pct}%</Text>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

export const RecentPaymentsWidgetCard: React.FC<{ rows: RecentPaymentRow[] }> = ({ rows }) => {
  const c = useThemeColors();

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={[styles.header, { borderBottomColor: c.borderSubtle }]}>
        <Text style={[styles.title, { color: c.textPrimary }]}>Oxirgi to‘lovlar</Text>
      </View>

      {rows.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyText, { color: c.textMuted }]}>Hozircha to‘lovlar yo‘q</Text>
        </View>
      ) : (
        rows.slice(0, 6).map((p, idx) => {
          const isPaid = String(p.status || '').toLowerCase() === 'paid' || String(p.status || '').toLowerCase() === 'tasdiqlangan';
          const isPending = String(p.status || '').toLowerCase().includes('pend') || String(p.status || '').toLowerCase().includes('kutil');
          const badgeBg = isPaid ? c.subtle : isPending ? c.warningBg : c.subtle;
          const badgeText = isPaid ? c.textSecondary : isPending ? c.warningText : c.textSecondary;

          return (
            <View
              key={p.id}
              style={[
                styles.payRow,
                idx < Math.min(rows.length, 6) - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: c.borderSubtle,
                },
              ]}
            >
              <View style={styles.payLeft}>
                <Text style={[styles.payName, { color: c.textPrimary }]} numberOfLines={1}>
                  {p.childName}
                </Text>
                <Text style={[styles.payGroup, { color: c.textMuted }]} numberOfLines={1}>
                  {p.groupName || 'Guruh'}
                </Text>
              </View>

              <Text style={[styles.payAmount, { color: c.textPrimary }]} numberOfLines={1}>
                {p.amount}
              </Text>

              <View style={styles.payRight}>
                <View style={[styles.methodPill, { backgroundColor: badgeBg }]}>
                  {isPending ? <View style={[styles.dot, { backgroundColor: c.warning }]} /> : null}
                  <Text style={[styles.methodText, { color: badgeText }]} numberOfLines={1}>
                    {p.method}
                  </Text>
                </View>
                <Text style={[styles.payTime, { color: c.textMuted }]} numberOfLines={1}>
                  {p.time}
                </Text>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  emptyWrap: {
    padding: 16,
  },
  emptyText: {
    fontSize: 12.5,
  },
  attRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  pctPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  payLeft: {
    flex: 1,
    minWidth: 0,
  },
  payName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  payGroup: {
    fontSize: 11,
    marginTop: 2,
  },
  payAmount: {
    fontSize: 12.5,
    fontWeight: '800',
    flexShrink: 0,
  },
  payRight: {
    alignItems: 'flex-end',
    gap: 3,
    flexShrink: 0,
  },
  methodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  methodText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  payTime: {
    fontSize: 10.5,
  },
});
