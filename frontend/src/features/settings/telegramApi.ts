import { http } from '@/shared/api/http';

export interface TelegramStatusResponse {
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

export const telegramApi = {
  async getStatus(): Promise<TelegramStatusResponse> {
    const res = await http.get('/telegram/status');
    return res.data.data;
  },

  async regenerateLinkToken(): Promise<{ linkToken: string; deepLink: string }> {
    const res = await http.post('/telegram/link-token');
    return res.data.data;
  },

  async unlink(): Promise<void> {
    await http.post('/telegram/unlink');
  },

  async sendTestMessage(): Promise<{ ok: boolean; message: string }> {
    const res = await http.post('/telegram/test');
    return res.data;
  },

  async sendDirectorSummary(date?: string): Promise<{ message: string }> {
    const res = await http.post('/telegram/director-summary', date ? { date } : {});
    return { message: res.data?.message || 'Direktor svodkasi yuborildi' };
  },

  async sendDailyReports(date?: string): Promise<{ message: string }> {
    const res = await http.post('/telegram/daily-reports', date ? { date } : {});
    return { message: res.data?.message || 'Kunlik hisobotlar yuborildi' };
  },
};
