import { http } from './http';
import { useServerConfig } from '../config/serverConfig';

export interface MobileNotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
  timeAgo?: string;
}

export interface TelegramStatusInfo {
  configured: boolean;
  botUsername: string;
  isConnected: boolean;
  deepLink: string;
  botStartLink?: string;
  tenantBotEnabled?: boolean;
  stats?: {
    connectedParents: number;
    totalParents: number;
    connectedStaff: number;
    totalStaff: number;
  } | null;
}

export const notificationsApi = {
  async getNotifications(role?: string): Promise<MobileNotificationItem[]> {
    if (useServerConfig.getState().useMock) {
      return [
        {
          id: 'notif-demo-1',
          title: 'Sinov bildirishnomasi',
          message: 'Tizim offline demo rejimida ishlamoqda.',
          type: 'info',
          isRead: false,
          createdAt: new Date().toISOString(),
          timeAgo: 'Hozir',
        },
      ];
    }
    try {
      const res = await http.get('/notifications', {
        params: role ? { role } : undefined,
      });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async markAsRead(id: string): Promise<void> {
    if (useServerConfig.getState().useMock) return;
    await http.patch(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    if (useServerConfig.getState().useMock) return;
    await http.patch('/notifications/read-all');
  },
};

export const telegramApi = {
  async getStatus(): Promise<TelegramStatusInfo> {
    if (useServerConfig.getState().useMock) {
      return {
        configured: true,
        botUsername: 'furqat_kindergartenbot',
        isConnected: false,
        deepLink: 'https://t.me/furqat_kindergartenbot?start=demo',
        botStartLink: 'https://t.me/furqat_kindergartenbot',
      };
    }
    const res = await http.get('/telegram/status');
    return res.data?.data;
  },

  async regenerateLinkToken(): Promise<{ linkToken: string; deepLink: string }> {
    const res = await http.post('/telegram/link-token');
    return res.data?.data;
  },

  async unlink(): Promise<void> {
    await http.post('/telegram/unlink');
  },

  async sendTest(): Promise<{ message: string }> {
    const res = await http.post('/telegram/test');
    return { message: res.data?.message || 'Test xabar yuborildi' };
  },

  async sendDirectorSummary(date?: string): Promise<{ message: string }> {
    const res = await http.post('/telegram/director-summary', date ? { date } : {});
    return { message: res.data?.message || 'Direktor svodkasi Telegramga yuborildi' };
  },

  async sendDailyReports(date?: string): Promise<{ message: string }> {
    const res = await http.post('/telegram/daily-reports', date ? { date } : {});
    return { message: res.data?.message || 'Kunlik hisobotlar Telegramga yuborildi' };
  },
};
