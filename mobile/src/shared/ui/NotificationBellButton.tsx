import React, { useState, useEffect, useCallback } from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useThemeColors } from '../theme/useThemeStore';
import { useAuthStore } from '../store/useAuthStore';
import { notificationsApi, type MobileNotificationItem } from '../api/sharedServices';
import { NotificationsModal } from './NotificationsModal';

export const NotificationBellButton: React.FC = () => {
  const c = useThemeColors();
  const role = useAuthStore((s) => s.role);
  const [items, setItems] = useState<MobileNotificationItem[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const list = await notificationsApi.getNotifications(role || undefined);
    setItems(list);
  }, [role]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => clearInterval(timer);
  }, [load]);

  const unreadCount = items.filter((i) => !i.isRead).length;

  const handleMarkRead = async (id: string) => {
    await notificationsApi.markAsRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllAsRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => {
          void load();
          setOpen(true);
        }}
        style={[styles.btn, { backgroundColor: c.subtle, borderColor: c.borderLight }]}
        activeOpacity={0.75}
      >
        <Bell size={18} color={c.textPrimary} />
        {unreadCount > 0 && (
          <View style={[styles.badge, { backgroundColor: c.danger }]}>
            <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <NotificationsModal
        visible={open}
        items={items}
        onClose={() => setOpen(false)}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
      />
    </>
  );
};

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
