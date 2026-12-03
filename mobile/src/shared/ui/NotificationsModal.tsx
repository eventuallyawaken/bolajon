import React from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Bell, CheckCheck, X } from 'lucide-react-native';
import { radius, spacing, typography } from '../theme/tokens';
import { useThemeColors } from '../theme/useThemeStore';
import type { MobileNotificationItem } from '../api/sharedServices';

interface NotificationsModalProps {
  visible: boolean;
  items: MobileNotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  items,
  onClose,
  onMarkRead,
  onMarkAllRead,
}) => {
  const c = useThemeColors();
  const unread = items.filter((n) => !n.isRead).length;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Bell size={18} color={c.primary} />
              <Text style={[styles.title, { color: c.textPrimary }]}>
                Bildirishnomalar {unread > 0 ? `(${unread})` : ''}
              </Text>
            </View>
            <View style={styles.headerActions}>
              {unread > 0 && (
                <TouchableOpacity onPress={onMarkAllRead} style={[styles.readAllBtn, { backgroundColor: c.primarySoft }]}>
                  <CheckCheck size={14} color={c.primaryDark} />
                  <Text style={[styles.readAllText, { color: c.primaryDark }]}>Barchasi o‘qildi</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <X size={20} color={c.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {items.length === 0 ? (
              <Text style={[styles.empty, { color: c.textMuted }]}>Hozircha bildirishnomalar yo‘q</Text>
            ) : (
              items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => !item.isRead && onMarkRead(item.id)}
                  activeOpacity={0.8}
                  style={[
                    styles.item,
                    {
                      backgroundColor: item.isRead ? c.subtle : c.primarySoft,
                      borderColor: item.isRead ? c.borderSubtle : c.primaryBorder,
                    },
                  ]}
                >
                  <View style={styles.itemTop}>
                    <Text style={[styles.itemTitle, { color: c.textPrimary }]}>{item.title}</Text>
                    {!item.isRead && <View style={[styles.dot, { backgroundColor: c.primary }]} />}
                  </View>
                  <Text style={[styles.itemMsg, { color: c.textSecondary }]}>{item.message}</Text>
                  <Text style={[styles.itemTime, { color: c.textMuted }]}>
                    {item.timeAgo || item.createdAt?.slice(0, 16).replace('T', ' ')}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '78%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, padding: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: typography.base, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  readAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md },
  readAllText: { fontSize: 11, fontWeight: '700' },
  closeBtn: { padding: 4 },
  list: { marginBottom: spacing.sm },
  empty: { textAlign: 'center', paddingVertical: spacing.xl, fontSize: typography.sm },
  item: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.sm },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemTitle: { flex: 1, fontSize: typography.sm, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  itemMsg: { fontSize: typography.xs, lineHeight: 18, marginTop: 4 },
  itemTime: { fontSize: 11, marginTop: 6 },
});
