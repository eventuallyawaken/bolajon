import { env } from '../../config/env.js';
import { escapeTgHtml } from './telegram.client.js';

export interface ActiveCardInfo {
  cardType: string;
  bankName: string;
  cardNumber: string;
  cardHolder: string;
  note?: string | null;
}

export function getTashkentNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));

  return {
    dateStr: `${year}-${month}-${day}`,
    monthStr: `${year}-${month}`,
    dayOfMonth: Number(day),
    hour,
    minute,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

export function formatMoney(amount: number | bigint): string {
  return `${Math.round(Number(amount)).toLocaleString('en-US').replace(/,/g, ' ')} so‘m`;
}

export function formatCardNumberGrouped(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw;
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function buildCabinetUrl(path = '/parent'): string {
  const base = (env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatActiveCardsBlock(cards: ActiveCardInfo[]): string {
  if (!cards.length) {
    return '<i>Hozircha hisobchi tomonidan faol karta biriktirilmagan.</i>';
  }
  return cards
    .map((c, idx) => {
      const label = (c.cardType || 'Karta').toUpperCase();
      const num = formatCardNumberGrouped(c.cardNumber);
      const line1 = `${idx + 1}. <b>${escapeTgHtml(label)}</b> (${escapeTgHtml(c.bankName)})`;
      const line2 = `   <code>${escapeTgHtml(num)}</code> — ${escapeTgHtml(c.cardHolder)}`;
      const line3 = c.note ? `\n   <i>ℹ️ ${escapeTgHtml(c.note)}</i>` : '';
      return `${line1}\n${line2}${line3}`;
    })
    .join('\n\n');
}

export function formatDebtReminderMessage(params: {
  orgName: string;
  childName: string;
  monthLabel: string;
  amount: number;
  baseAmount?: number | null;
  excusedDaysCount?: number;
  deductionAmount?: number;
  cards: ActiveCardInfo[];
}): string {
  const lines: string[] = [
    `💳 <b>To‘lov eslatmasi — ${escapeTgHtml(params.orgName)}</b>`,
    ``,
    `👶 Tarbiyalanuvchi: <b>${escapeTgHtml(params.childName)}</b>`,
    `📅 Davr: <b>${escapeTgHtml(params.monthLabel)}</b>`,
    `💰 To‘lanishi kerak summa: <b>${escapeTgHtml(formatMoney(params.amount))}</b>`,
  ];

  if (params.deductionAmount && params.deductionAmount > 0 && params.baseAmount) {
    lines.push(
      `🩺 Sababli/kasallik chegirmasi: <b>-${escapeTgHtml(formatMoney(params.deductionAmount))}</b> (${params.excusedDaysCount || 0} kun, asosiy tarif: ${escapeTgHtml(formatMoney(params.baseAmount))})`
    );
  }

  lines.push(
    ``,
    `🏦 <b>To‘lov uchun faol bog‘cha kartalari (Hisobchi kiritgan):</b>`,
    formatActiveCardsBlock(params.cards),
    ``,
    `📲 To‘lovni amalga oshirgach, chek rasmini Ota-ona kabinetiga yuklang: ${escapeTgHtml(buildCabinetUrl('/parent/payments'))}`
  );

  return lines.join('\n');
}

export function formatDirectorDailySummaryMessage(params: {
  orgName: string;
  dateStr: string;
  presentCount: number;
  totalChildren: number;
  todayRevenue: number;
  pendingCount: number;
  todayExpense: number;
  totalDebt: number;
}): string {
  const pct =
    params.totalChildren > 0
      ? Math.round((params.presentCount / params.totalChildren) * 100)
      : 0;
  const net = params.todayRevenue - params.todayExpense;

  return [
    `📊 <b>Direktor kunlik svodkasi — ${escapeTgHtml(params.orgName)}</b>`,
    `📅 Sana: <b>${escapeTgHtml(params.dateStr)}</b> (19:00 hisoboti)`,
    ``,
    `👶 Bugungi davomat: <b>${params.presentCount} / ${params.totalChildren}</b> (${pct}%)`,
    `💵 Bugun kelib tushgan to‘lov: <b>${escapeTgHtml(formatMoney(params.todayRevenue))}</b>`,
    `⏳ Tasdiq kutayotgan cheklar: <b>${params.pendingCount} ta</b>`,
    `🧾 Bugungi chiqimlar: <b>${escapeTgHtml(formatMoney(params.todayExpense))}</b>`,
    `📈 Kunlik sof farq: <b>${escapeTgHtml(formatMoney(net))}</b>`,
    `📉 Umumiy ochiq qarzdorlik: <b>${escapeTgHtml(formatMoney(params.totalDebt))}</b>`,
  ].join('\n');
}

export function formatNotificationTelegramText(params: {
  title: string;
  message: string;
  type?: string;
  link?: string;
}): string {
  const icon =
    params.type === 'danger'
      ? '🚨'
      : params.type === 'warning'
        ? '⚠️'
        : params.type === 'success'
          ? '✅'
          : '🔔';
  const lines = [`${icon} <b>${escapeTgHtml(params.title)}</b>`, ``, escapeTgHtml(params.message)];
  if (params.link && !buildCabinetUrl(params.link).includes('localhost')) {
    lines.push(``, `🔗 ${escapeTgHtml(buildCabinetUrl(params.link))}`);
  }
  return lines.join('\n');
}
