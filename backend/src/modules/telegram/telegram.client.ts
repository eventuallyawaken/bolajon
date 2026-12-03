import { env } from '../../config/env.js';

export interface TelegramApiResponse<T = unknown> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
}

export interface TelegramSendOptions {
  parseMode?: 'HTML' | 'Markdown';
  replyMarkup?: Record<string, unknown>;
  disableWebPagePreview?: boolean;
}

const API_BASE = 'https://api.telegram.org';

export function escapeTgHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isTelegramConfigured(): boolean {
  return Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_BOT_TOKEN.includes(':'));
}

export function getTelegramBotUsername(): string {
  return (env.TELEGRAM_BOT_USERNAME || 'furqat_kindergartenbot').replace(/^@/, '');
}

async function callTelegram<T = unknown>(
  method: string,
  body?: Record<string, unknown>,
  timeoutMs = 15000
): Promise<TelegramApiResponse<T>> {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN is not configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      signal: controller.signal,
    });
    const json = (await res.json()) as TelegramApiResponse<T>;
    return json;
  } catch (err: any) {
    return { ok: false, description: err?.message || 'Telegram request failed' };
  } finally {
    clearTimeout(timer);
  }
}

export const telegramClient = {
  async getMe() {
    return callTelegram<{ id: number; username?: string; first_name?: string }>('getMe', {}, 10000);
  },

  async getUpdates(offset: number, timeoutSeconds = 25) {
    return callTelegram<any[]>(
      'getUpdates',
      {
        offset,
        timeout: timeoutSeconds,
        allowed_updates: ['message'],
      },
      (timeoutSeconds + 10) * 1000
    );
  },

  async sendMessage(chatId: string | number, text: string, options: TelegramSendOptions = {}) {
    if (!isTelegramConfigured() || !chatId) return { ok: false, description: 'Disabled' };
    return callTelegram('sendMessage', {
      chat_id: chatId,
      text: text.slice(0, 4000),
      parse_mode: options.parseMode || 'HTML',
      disable_web_page_preview: options.disableWebPagePreview ?? true,
      ...(options.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
    });
  },

  async sendPhoto(
    chatId: string | number,
    photoSource: string,
    caption?: string,
    options: TelegramSendOptions = {}
  ) {
    if (!isTelegramConfigured() || !chatId || !photoSource) {
      return { ok: false, description: 'Disabled' };
    }

    if (photoSource.startsWith('data:image/')) {
      const match = photoSource.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) return { ok: false, description: 'Invalid image data URL' };

      const mime = match[1];
      const ext = mime.split('/')[1] || 'jpg';
      const buffer = Buffer.from(match[2], 'base64');
      const form = new FormData();
      form.append('chat_id', String(chatId));
      form.append('photo', new Blob([buffer], { type: mime }), `pickup.${ext}`);
      if (caption) form.append('caption', caption.slice(0, 1000));
      form.append('parse_mode', options.parseMode || 'HTML');

      try {
        const res = await fetch(`${API_BASE}/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, {
          method: 'POST',
          body: form,
        });
        return (await res.json()) as TelegramApiResponse;
      } catch (err: any) {
        return { ok: false, description: err?.message || 'sendPhoto failed' };
      }
    }

    return callTelegram('sendPhoto', {
      chat_id: chatId,
      photo: photoSource,
      ...(caption ? { caption: caption.slice(0, 1000) } : {}),
      parse_mode: options.parseMode || 'HTML',
    });
  },
};
