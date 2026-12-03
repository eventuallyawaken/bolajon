import crypto from 'crypto';
import { prisma } from '../../config/db.js';
import { buildPhoneVariants, formatUzPhoneSpaced } from '../../common/utils/phone.js';
import { formatBillingMonthLabel } from '../payments/billing.service.js';
import {
  escapeTgHtml,
  getTelegramBotUsername,
  isTelegramConfigured,
  telegramClient,
} from './telegram.client.js';
import {
  buildCabinetUrl,
  formatActiveCardsBlock,
  formatDebtReminderMessage,
  formatDirectorDailySummaryMessage,
  formatMoney,
  formatNotificationTelegramText,
  getTashkentNow,
} from './telegram.formatters.js';

const ROLE_SLUGS_BY_TARGET: Record<string, string[]> = {
  director: ['director', 'direktor'],
  direktor: ['director', 'direktor'],
  teacher: ['teacher', 'tarbiyachi'],
  tarbiyachi: ['teacher', 'tarbiyachi'],
  accountant: ['accountant', 'hisobchi'],
  hisobchi: ['accountant', 'hisobchi'],
  nurse: ['nurse', 'hamshira'],
  hamshira: ['nurse', 'hamshira'],
  parent: ['parent', 'ota_ona'],
  ota_ona: ['parent', 'ota_ona'],
};

const HEALTH_LABELS: Record<string, string> = {
  healthy: 'Sog‘lom',
  flu: 'Shamollash alomati',
  cold: 'Shamollash alomati',
  fever: 'Isitmasi bor',
  quarantine: 'Karantin / Izolyatsiya',
  complaint: 'Tibbiy shikoyat',
};

const CONTACT_REQUEST_KEYBOARD = {
  keyboard: [[{ text: '📱 Telefon raqamimni yuborish', request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

function buildMainMenuKeyboard(includeDirectorBtn: boolean) {
  const rows: any[][] = [
    [{ text: '📊 Farzandim holati' }, { text: '🍽 Bugungi menyu' }],
    [{ text: '💳 To‘lov va Kartalar' }, { text: '🚗 Olib ketish' }],
  ];
  if (includeDirectorBtn) {
    rows.push([{ text: '📈 Bugungi hisobot' }, { text: 'ℹ️ Yordam' }]);
  } else {
    rows.push([{ text: 'ℹ️ Yordam' }]);
  }
  return {
    keyboard: rows,
    resize_keyboard: true,
  };
}

function getLast9Digits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

async function getTenantConfigAndCards(tenantId: string) {
  const [tenant, cards] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, status: true, deletedAt: true, features: true },
    }),
    prisma.paymentCard.findMany({
      where: { tenantId, deletedAt: null, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    }),
  ]);
  return { tenant, cards };
}

function filterCardsForBranch<T extends { branchId: string | null }>(
  cards: T[],
  branchId?: string | null
): T[] {
  if (!branchId) return cards;
  const matched = cards.filter((c) => !c.branchId || c.branchId === branchId);
  return matched.length > 0 ? matched : cards;
}

export const telegramService = {
  isConfigured: isTelegramConfigured,
  getBotUsername: getTelegramBotUsername,

  isTenantTelegramEnabled(featuresRaw: unknown): boolean {
    if (!isTelegramConfigured()) return false;
    const f = (featuresRaw as Record<string, any>) || {};
    return f.telegramBotEnabled !== false;
  },

  async findChatIdsForChildParents(tenantId: string, childId: string): Promise<string[]> {
    const child = await prisma.child.findFirst({
      where: { id: childId, tenantId, deletedAt: null },
      include: {
        parents: { include: { parent: true } },
      },
    });
    if (!child || child.parents.length === 0) return [];

    const chatIds = new Set<string>();
    const phoneSet = new Set<string>();

    for (const cp of child.parents) {
      if (cp.parent?.telegramChatId) {
        chatIds.add(cp.parent.telegramChatId);
      }
      if (cp.parent?.phone) {
        for (const variant of buildPhoneVariants(cp.parent.phone)) {
          phoneSet.add(variant);
        }
      }
    }

    if (phoneSet.size > 0) {
      const users = await prisma.user.findMany({
        where: {
          tenantId,
          deletedAt: null,
          status: 'active',
          telegramChatId: { not: null },
          phone: { in: Array.from(phoneSet) },
        },
        select: { telegramChatId: true },
      });
      for (const u of users) {
        if (u.telegramChatId) chatIds.add(u.telegramChatId);
      }
    }

    return Array.from(chatIds);
  },

  async findChatIdsForTarget(
    tenantId: string,
    opts: { userId?: string | null; targetRole?: string | null }
  ): Promise<string[]> {
    const chatIds = new Set<string>();

    if (opts.userId) {
      const user = await prisma.user.findUnique({
        where: { id: opts.userId },
        select: { telegramChatId: true, phone: true },
      });
      if (user?.telegramChatId) {
        chatIds.add(user.telegramChatId);
      } else if (user?.phone) {
        const variants = buildPhoneVariants(user.phone);
        const parent = await prisma.parent.findFirst({
          where: { tenantId, phone: { in: variants }, telegramChatId: { not: null } },
          select: { telegramChatId: true },
        });
        if (parent?.telegramChatId) chatIds.add(parent.telegramChatId);
      }
      return Array.from(chatIds);
    }

    const roleSlug = (opts.targetRole || 'all').toLowerCase();
    const roleFilter =
      roleSlug === 'all' ? undefined : ROLE_SLUGS_BY_TARGET[roleSlug] || [roleSlug];

    const users = await prisma.user.findMany({
      where: {
        tenantId,
        deletedAt: null,
        status: 'active',
        telegramChatId: { not: null },
        ...(roleFilter ? { role: { slug: { in: roleFilter } } } : {}),
      },
      select: { telegramChatId: true },
    });
    for (const u of users) {
      if (u.telegramChatId) chatIds.add(u.telegramChatId);
    }

    if (roleSlug === 'all' || roleSlug === 'parent' || roleSlug === 'ota_ona') {
      const parents = await prisma.parent.findMany({
        where: { tenantId, telegramChatId: { not: null } },
        select: { telegramChatId: true },
      });
      for (const p of parents) {
        if (p.telegramChatId) chatIds.add(p.telegramChatId);
      }
    }

    return Array.from(chatIds);
  },

  async relayNotificationToChats(
    tenantId: string,
    chatIds: string[],
    payload: { title: string; message: string; type?: string; link?: string; photoUrl?: string }
  ): Promise<number> {
    if (!isTelegramConfigured() || chatIds.length === 0) return 0;

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { features: true, status: true, deletedAt: true },
    });
    if (!tenant || tenant.deletedAt || tenant.status === 'suspended') return 0;
    if (!this.isTenantTelegramEnabled(tenant.features)) return 0;

    const text = formatNotificationTelegramText(payload);
    const unique = Array.from(new Set(chatIds.filter(Boolean)));
    let delivered = 0;

    for (const chatId of unique) {
      const res = await telegramClient.sendMessage(chatId, text);
      if (res.ok) delivered += 1;
      if (payload.photoUrl) {
        await telegramClient.sendPhoto(chatId, payload.photoUrl, payload.title);
      }
    }

    return delivered;
  },

  async getStatusForUser(tenantId: string | null, userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        tenant: { select: { name: true, features: true } },
      },
    });
    if (!user) {
      return {
        configured: isTelegramConfigured(),
        botUsername: getTelegramBotUsername(),
        isConnected: false,
        deepLink: `https://t.me/${getTelegramBotUsername()}`,
      };
    }

    let linkToken = user.telegramLinkToken;
    if (!linkToken) {
      linkToken = `LINK_${user.id.slice(0, 8)}_${crypto.randomBytes(6).toString('hex')}`;
      await prisma.user.update({
        where: { id: user.id },
        data: { telegramLinkToken: linkToken },
      });
    }

    let chatId = user.telegramChatId;
    if (!chatId && tenantId) {
      const variants = buildPhoneVariants(user.phone);
      const matchedParent = await prisma.parent.findFirst({
        where: { tenantId, phone: { in: variants }, telegramChatId: { not: null } },
        select: { telegramChatId: true },
      });
      if (matchedParent?.telegramChatId) {
        chatId = matchedParent.telegramChatId;
        await prisma.user.update({
          where: { id: user.id },
          data: { telegramChatId: chatId },
        });
      }
    }

    const botUsername = getTelegramBotUsername();
    const roleSlug = (user.role?.slug || '').toLowerCase();
    const isStaffManager = ['director', 'direktor', 'accountant', 'hisobchi'].includes(roleSlug);

    let tenantStats: {
      connectedParents: number;
      totalParents: number;
      connectedStaff: number;
      totalStaff: number;
    } | null = null;

    if (tenantId && isStaffManager) {
      const [connectedParents, totalParents, connectedStaff, totalStaff] = await Promise.all([
        prisma.parent.count({ where: { tenantId, telegramChatId: { not: null } } }),
        prisma.parent.count({ where: { tenantId } }),
        prisma.user.count({
          where: {
            tenantId,
            deletedAt: null,
            status: 'active',
            telegramChatId: { not: null },
            role: { slug: { notIn: ['parent', 'ota_ona', 'superadmin'] } },
          },
        }),
        prisma.user.count({
          where: {
            tenantId,
            deletedAt: null,
            status: 'active',
            role: { slug: { notIn: ['parent', 'ota_ona', 'superadmin'] } },
          },
        }),
      ]);
      tenantStats = { connectedParents, totalParents, connectedStaff, totalStaff };
    }

    return {
      configured: isTelegramConfigured(),
      botUsername,
      isConnected: Boolean(chatId),
      deepLink: `https://t.me/${botUsername}?start=${linkToken}`,
      botStartLink: `https://t.me/${botUsername}`,
      tenantBotEnabled: user.tenant ? this.isTenantTelegramEnabled(user.tenant.features) : true,
      stats: tenantStats,
    };
  },

  async regenerateLinkToken(userId: string) {
    const linkToken = `LINK_${userId.slice(0, 8)}_${crypto.randomBytes(6).toString('hex')}`;
    await prisma.user.update({
      where: { id: userId },
      data: { telegramLinkToken: linkToken },
    });
    const botUsername = getTelegramBotUsername();
    return {
      linkToken,
      deepLink: `https://t.me/${botUsername}?start=${linkToken}`,
    };
  },

  async unlinkUser(tenantId: string | null, userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { phone: true },
    });
    await prisma.user.update({
      where: { id: userId },
      data: { telegramChatId: null },
    });
    if (tenantId && user?.phone) {
      const variants = buildPhoneVariants(user.phone);
      await prisma.parent.updateMany({
        where: { tenantId, phone: { in: variants } },
        data: { telegramChatId: null },
      });
    }
    return { unlinked: true };
  },

  async sendTestMessage(tenantId: string | null, userId: string) {
    if (!isTelegramConfigured()) {
      return { ok: false, message: 'TELEGRAM_BOT_TOKEN sozlanmagan' };
    }
    const status = await this.getStatusForUser(tenantId, userId);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { telegramChatId: true, fullName: true },
    });
    if (!user?.telegramChatId || !status.isConnected) {
      return {
        ok: false,
        message: 'Avval Telegram botga /start bosib raqamingizni ulang',
      };
    }

    const res = await telegramClient.sendMessage(
      user.telegramChatId,
      `✅ <b>Test xabari — Bolajon ERP</b>\n\nSalom, <b>${escapeTgHtml(user.fullName)}</b>! Bot aloqasi muvaffaqiyatli ishlayapti.`
    );
    return {
      ok: Boolean(res.ok),
      message: res.ok
        ? 'Telegramingizga test xabari yuborildi!'
        : res.description || 'Xabar yuborishda xatolik',
    };
  },

  async linkByStartToken(token: string, chatId: string) {
    const user = await prisma.user.findFirst({
      where: { telegramLinkToken: token, deletedAt: null, status: 'active' },
      include: { role: true, tenant: true },
    });
    if (!user) return null;

    await prisma.user.update({
      where: { id: user.id },
      data: { telegramChatId: chatId },
    });

    if (user.tenantId && user.phone) {
      const variants = buildPhoneVariants(user.phone);
      await prisma.parent.updateMany({
        where: { tenantId: user.tenantId, phone: { in: variants } },
        data: { telegramChatId: chatId },
      });
    }

    return user;
  },

  async linkByPhone(rawPhone: string, chatId: string) {
    const variants = buildPhoneVariants(rawPhone);
    const tail9 = getLast9Digits(rawPhone);

    // Match users
    let users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'active',
        phone: { in: variants },
      },
      include: { role: true, tenant: true },
    });

    if (users.length === 0 && tail9.length === 9) {
      const allActiveUsers = await prisma.user.findMany({
        where: { deletedAt: null, status: 'active' },
        include: { role: true, tenant: true },
      });
      users = allActiveUsers.filter((u) => getLast9Digits(u.phone) === tail9);
    }

    // Match parents
    let parents = await prisma.parent.findMany({
      where: { phone: { in: variants } },
      include: {
        children: {
          include: {
            child: {
              select: { id: true, fullName: true, deletedAt: true, group: { select: { name: true } } },
            },
          },
        },
      },
    });

    if (parents.length === 0 && tail9.length === 9) {
      const allParents = await prisma.parent.findMany({
        include: {
          children: {
            include: {
              child: {
                select: { id: true, fullName: true, deletedAt: true, group: { select: { name: true } } },
              },
            },
          },
        },
      });
      parents = allParents.filter((p) => getLast9Digits(p.phone) === tail9);
    }

    if (users.length === 0 && parents.length === 0) {
      return { matched: false as const, normalizedPhone: formatUzPhoneSpaced(rawPhone) };
    }

    if (users.length > 0) {
      await prisma.user.updateMany({
        where: { id: { in: users.map((u) => u.id) } },
        data: { telegramChatId: chatId },
      });
    }

    if (parents.length > 0) {
      await prisma.parent.updateMany({
        where: { id: { in: parents.map((p) => p.id) } },
        data: { telegramChatId: chatId },
      });
    }

    const childNames: string[] = [];
    for (const p of parents) {
      for (const cp of p.children) {
        if (cp.child && !cp.child.deletedAt) {
          childNames.push(`${cp.child.fullName} (${cp.child.group?.name || ''})`);
        }
      }
    }

    const isDirectorOrStaff = users.some((u) =>
      ['director', 'direktor', 'accountant', 'hisobchi', 'teacher', 'tarbiyachi', 'nurse', 'hamshira'].includes(
        (u.role?.slug || '').toLowerCase()
      )
    );

    const displayName = users[0]?.fullName || parents[0]?.fullName || 'Foydalanuvchi';
    return {
      matched: true as const,
      displayName,
      childNames: Array.from(new Set(childNames)),
      isDirectorOrStaff,
    };
  },

  async resolveChatActor(chatId: string) {
    const [users, parents] = await Promise.all([
      prisma.user.findMany({
        where: { telegramChatId: chatId, deletedAt: null, status: 'active' },
        include: { role: true, tenant: true },
      }),
      prisma.parent.findMany({
        where: { telegramChatId: chatId },
        include: {
          children: {
            include: {
              child: {
                include: { group: true, branch: true },
              },
            },
          },
        },
      }),
    ]);

    const childrenMap = new Map<string, any>();
    for (const p of parents) {
      for (const cp of p.children) {
        if (cp.child && !cp.child.deletedAt) {
          childrenMap.set(cp.child.id, cp.child);
        }
      }
    }

    // Also resolve children if user phone matches Parent records
    if (users.length > 0) {
      const userPhones = users.flatMap((u) => buildPhoneVariants(u.phone));
      if (userPhones.length > 0) {
        const extraParents = await prisma.parent.findMany({
          where: { phone: { in: userPhones } },
          include: {
            children: {
              include: {
                child: { include: { group: true, branch: true } },
              },
            },
          },
        });
        for (const p of extraParents) {
          for (const cp of p.children) {
            if (cp.child && !cp.child.deletedAt) {
              childrenMap.set(cp.child.id, cp.child);
            }
          }
        }
      }
    }

    const isDirectorOrManager = users.some((u) =>
      ['director', 'direktor', 'accountant', 'hisobchi'].includes((u.role?.slug || '').toLowerCase())
    );
    const isStaff = users.some((u) =>
      ['director', 'direktor', 'accountant', 'hisobchi', 'teacher', 'tarbiyachi', 'nurse', 'hamshira'].includes(
        (u.role?.slug || '').toLowerCase()
      )
    );

    return {
      users,
      parents,
      children: Array.from(childrenMap.values()),
      isDirectorOrManager,
      isStaff,
    };
  },

  async sendDebtRemindersForTenant(
    tenantId: string,
    targetBillingMonth?: string
  ): Promise<{ totalDebtors: number; notifiedWeb: number; sentTelegram: number }> {
    const billingMonth = targetBillingMonth || getTashkentNow().monthStr;
    const monthLabel = formatBillingMonthLabel(billingMonth);
    const { tenant, cards } = await getTenantConfigAndCards(tenantId);
    if (!tenant || tenant.deletedAt || tenant.status === 'suspended') {
      return { totalDebtors: 0, notifiedWeb: 0, sentTelegram: 0 };
    }

    const overdueInvoices = await prisma.payment.findMany({
      where: {
        tenantId,
        status: 'overdue',
        ...(targetBillingMonth ? { billingMonth } : {}),
      },
      include: {
        child: {
          include: {
            group: { select: { name: true } },
            parents: { include: { parent: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Deduplicate per child (latest open invoice)
    const byChild = new Map<string, (typeof overdueInvoices)[number]>();
    for (const inv of overdueInvoices) {
      if (inv.child && !inv.child.deletedAt && !byChild.has(inv.childId)) {
        byChild.set(inv.childId, inv);
      }
    }

    let notifiedWeb = 0;
    let sentTelegram = 0;

    for (const inv of byChild.values()) {
      const child = inv.child;
      const branchCards = filterCardsForBranch(cards, child.branchId);
      const amount = Number(inv.amount);
      const periodLabel = inv.month || monthLabel;

      // 1. Web notification to linked parent User accounts
      const phoneSet = new Set<string>();
      for (const cp of child.parents) {
        if (cp.parent?.phone) {
          buildPhoneVariants(cp.parent.phone).forEach((v) => phoneSet.add(v));
        }
      }
      if (phoneSet.size > 0) {
        const parentUsers = await prisma.user.findMany({
          where: {
            tenantId,
            deletedAt: null,
            status: 'active',
            phone: { in: Array.from(phoneSet) },
            role: { slug: { in: ['parent', 'ota_ona'] } },
          },
          select: { id: true },
        });
        if (parentUsers.length > 0) {
          const cardsSummary = branchCards.length
            ? ` Karta: ${branchCards.map((c) => `${c.cardType.toUpperCase()} ${c.cardNumber}`).join(' | ')}`
            : '';
          await prisma.notification.createMany({
            data: parentUsers.map((u) => ({
              tenantId,
              userId: u.id,
              childId: child.id,
              category: 'payment',
              targetRole: 'parent',
              title: `To‘lov eslatmasi: ${child.fullName}`,
              message: `${periodLabel} uchun ${amount.toLocaleString()} so‘m to‘lov kutilmoqda.${cardsSummary}`,
              type: 'warning',
              link: '/parent/payments',
            })),
          });
          notifiedWeb += parentUsers.length;
        }
      }

      // 2. Rich Telegram debt reminder with Accountant's active bank cards
      if (this.isTenantTelegramEnabled(tenant.features)) {
        const chatIds = await this.findChatIdsForChildParents(tenantId, child.id);
        if (chatIds.length > 0) {
          const text = formatDebtReminderMessage({
            orgName: tenant.name,
            childName: child.fullName,
            monthLabel: periodLabel,
            amount,
            baseAmount: inv.baseAmount !== null ? Number(inv.baseAmount) : null,
            excusedDaysCount: inv.excusedDaysCount,
            deductionAmount: Number(inv.deductionAmount || 0),
            cards: branchCards,
          });
          for (const chatId of chatIds) {
            const res = await telegramClient.sendMessage(chatId, text);
            if (res.ok) sentTelegram += 1;
          }
        }
      }
    }

    return {
      totalDebtors: byChild.size,
      notifiedWeb,
      sentTelegram,
    };
  },

  async sendDirectorDailySummary(tenantId: string, targetDateStr?: string) {
    const dateStr = targetDateStr || getTashkentNow().dateStr;
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, status: true, deletedAt: true, features: true },
    });
    if (!tenant || tenant.deletedAt || tenant.status === 'suspended') {
      return { sentTelegram: 0 };
    }

    const startOfDay = new Date(`${dateStr}T00:00:00+05:00`);
    const endOfDay = new Date(`${dateStr}T23:59:59+05:00`);

    const [totalChildren, attendances, paidToday, pendingCount, expensesToday, overdueAll] =
      await Promise.all([
        prisma.child.count({ where: { tenantId, deletedAt: null, status: 'active' } }),
        prisma.attendance.findMany({
          where: { tenantId, date: dateStr },
          select: { isPresent: true },
        }),
        prisma.payment.findMany({
          where: { tenantId, status: 'paid', paidAt: { gte: startOfDay, lte: endOfDay } },
          select: { amount: true },
        }),
        prisma.payment.count({ where: { tenantId, status: 'pending' } }),
        prisma.expense.findMany({
          where: { tenantId, date: dateStr },
          select: { amount: true },
        }),
        prisma.payment.findMany({
          where: { tenantId, status: 'overdue' },
          select: { amount: true },
        }),
      ]);

    const presentCount = attendances.filter((a) => a.isPresent).length;
    const todayRevenue = paidToday.reduce((sum, p) => sum + Number(p.amount), 0);
    const todayExpense = expensesToday.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalDebt = overdueAll.reduce((sum, o) => sum + Number(o.amount), 0);

    const text = formatDirectorDailySummaryMessage({
      orgName: tenant.name,
      dateStr,
      presentCount,
      totalChildren,
      todayRevenue,
      pendingCount,
      todayExpense,
      totalDebt,
    });

    await prisma.notification.create({
      data: {
        tenantId,
        targetRole: 'director',
        category: 'system',
        type: 'info',
        title: `Kunlik Direktor svodkasi (${dateStr})`,
        message: `Davomat: ${presentCount}/${totalChildren}. Bugungi tushum: ${formatMoney(todayRevenue)}, chiqim: ${formatMoney(todayExpense)}, tasdiq kutayotgan cheklar: ${pendingCount} ta.`,
        link: '/dashboard',
      },
    });

    let sentTelegram = 0;
    if (this.isTenantTelegramEnabled(tenant.features)) {
      const directorChatIds = await this.findChatIdsForTarget(tenantId, {
        targetRole: 'director',
      });
      for (const chatId of directorChatIds) {
        const res = await telegramClient.sendMessage(chatId, text);
        if (res.ok) sentTelegram += 1;
      }
    }

    return {
      dateStr,
      presentCount,
      totalChildren,
      todayRevenue,
      pendingCount,
      todayExpense,
      totalDebt,
      sentTelegram,
    };
  },

  async sendParentEveningReports(tenantId: string, targetDateStr?: string) {
    const dateStr = targetDateStr || getTashkentNow().dateStr;
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, status: true, deletedAt: true, features: true },
    });
    if (!tenant || tenant.deletedAt || tenant.status === 'suspended' || !this.isTenantTelegramEnabled(tenant.features)) {
      return { sentTelegram: 0 };
    }

    const [children, menus, attendances, pickups] = await Promise.all([
      prisma.child.findMany({
        where: { tenantId, deletedAt: null, status: 'active' },
        include: { group: true, parents: { include: { parent: true } } },
      }),
      prisma.dailyMenu.findMany({ where: { tenantId }, orderBy: { createdAt: 'asc' } }),
      prisma.attendance.findMany({ where: { tenantId, date: dateStr } }),
      prisma.pickupAuthorization.findMany({ where: { tenantId, pickupDate: dateStr } }),
    ]);

    const attMap = new Map(attendances.map((a) => [a.childId, a]));
    let sentTelegram = 0;

    for (const child of children) {
      const chatIds = await this.findChatIdsForChildParents(tenantId, child.id);
      if (chatIds.length === 0) continue;

      const att = attMap.get(child.id);
      const branchMenus = filterCardsForBranch(menus, child.branchId);
      const childPickups = pickups.filter((p) => p.childId === child.id && p.status === 'picked_up');

      const lines = [
        `📋 <b>Kunlik qisqa hisobot — ${escapeTgHtml(child.fullName)}</b>`,
        `📅 Sana: <b>${escapeTgHtml(dateStr)}</b> | Guruh: ${escapeTgHtml(child.group?.name || '')}`,
        ``,
      ];

      if (att) {
        const st = att.isPresent ? '✅ Bog‘chada bo‘ldi' : '❌ Kelmadi';
        const hs = HEALTH_LABELS[att.healthStatus] || att.healthStatus;
        lines.push(`🩺 Davomat: <b>${st}</b> | Harorat: <b>${att.temperature}°C</b> (${escapeTgHtml(hs)})`);
        if (att.notes) lines.push(`📝 Tarbiyachi izohi: <i>${escapeTgHtml(att.notes)}</i>`);
      } else {
        lines.push(`🩺 Davomat: <i>Bugungi davomat belgilanmagan</i>`);
      }

      if (branchMenus.length > 0) {
        lines.push(
          `🍽 Bugungi taomlar: ${branchMenus.map((m) => `${escapeTgHtml(m.mealType)}: ${escapeTgHtml(m.dishName)}`).join('; ')}`
        );
      }

      if (childPickups.length > 0) {
        const last = childPickups[childPickups.length - 1];
        lines.push(`🚗 Olib ketildi: <b>${escapeTgHtml(last.personName)}</b> (${escapeTgHtml(last.relation)})`);
      }

      const msg = lines.join('\n');
      for (const chatId of chatIds) {
        const res = await telegramClient.sendMessage(chatId, msg);
        if (res.ok) sentTelegram += 1;
      }
    }

    return { dateStr, sentTelegram };
  },

  async handleIncomingMessage(message: any) {
    const chatId = String(message?.chat?.id || '');
    if (!chatId) return;

    const text = typeof message.text === 'string' ? message.text.trim() : '';

    // 1. Contact shared via 1-tap button
    if (message.contact?.phone_number) {
      const result = await this.linkByPhone(message.contact.phone_number, chatId);
      if (!result.matched) {
        await telegramClient.sendMessage(
          chatId,
          `⚠️ Kechirasiz, <b>${escapeTgHtml(result.normalizedPhone)}</b> raqami bog‘cha bazasidan topilmadi.\n\nIltimos bog‘cha administratori yoki tarbiyachingizga telefon raqamingizni tizimga kiritishni so‘rang.`,
          { replyMarkup: CONTACT_REQUEST_KEYBOARD }
        );
        return;
      }

      const childrenText =
        result.childNames.length > 0
          ? `\n👶 Biriktirilgan farzand(lar): <b>${escapeTgHtml(result.childNames.join(', '))}</b>`
          : '';
      await telegramClient.sendMessage(
        chatId,
        `✅ <b>Muvaffaqiyatli ulandingiz, ${escapeTgHtml(result.displayName)}!</b>${childrenText}\n\n📲 Endi barcha xabarlar (keldi-ketdi, harorat, menyu, to‘lov cheklari va eslatmalar) shu Telegram orqali ham avtomatik kelib turadi.`,
        { replyMarkup: buildMainMenuKeyboard(result.isDirectorOrStaff) }
      );
      return;
    }

    // 2. /start command (bare /start OR ?start=LINK_...)
    if (text.startsWith('/start')) {
      const payload = text.split(/\s+/)[1] || '';
      if (payload && payload.startsWith('LINK_')) {
        const user = await this.linkByStartToken(payload, chatId);
        if (user) {
          const isStaff = ['director', 'direktor', 'accountant', 'hisobchi', 'teacher', 'tarbiyachi', 'nurse', 'hamshira'].includes(
            (user.role?.slug || '').toLowerCase()
          );
          await telegramClient.sendMessage(
            chatId,
            `✅ <b>Bot muvaffaqiyatli ulandi!</b>\n\n👤 Foydalanuvchi: <b>${escapeTgHtml(user.fullName)}</b> (${escapeTgHtml(user.role?.name || '')})\n\n📲 Endi tizimdagi barcha muhim bildirishnomalar shu yerga avtomatik yuboriladi.`,
            { replyMarkup: buildMainMenuKeyboard(isStaff) }
          );
          return;
        }
      }

      const existingActor = await this.resolveChatActor(chatId);
      if (existingActor.users.length > 0 || existingActor.parents.length > 0) {
        const name = existingActor.users[0]?.fullName || existingActor.parents[0]?.fullName || '';
        await telegramClient.sendMessage(
          chatId,
          `👋 Xush kelibsiz, <b>${escapeTgHtml(name)}</b>! Sizning Telegram hisobingiz tizimga allaqachon ulangan.\n\nPastdagi menyu tugmalaridan foydalanishingiz mumkin:`,
          { replyMarkup: buildMainMenuKeyboard(existingActor.isStaff) }
        );
        return;
      }

      await telegramClient.sendMessage(
        chatId,
        `👋 <b>Assalomu alaykum! Bolajon ERP (@${escapeTgHtml(getTelegramBotUsername())}) botiga xush kelibsiz!</b>\n\n📱 SMS xizmati faollashtirilgunga qadar barcha keldi-ketdi, harorat, menyu, olib ketish va to‘lov xabarlari shu bot orqali yuboriladi.\n\n🔗 Ulanish uchun pastdagi <b>"📱 Telefon raqamimni yuborish"</b> tugmasini bosing (yoki raqamingizni <code>+998 90 123 45 67</code> shaklida yozing):`,
        { replyMarkup: CONTACT_REQUEST_KEYBOARD }
      );
      return;
    }

    // 3. Check if already linked; if not and user typed a phone number, try linking
    const actor = await this.resolveChatActor(chatId);
    if (actor.users.length === 0 && actor.parents.length === 0) {
      const digitsOnly = text.replace(/\D/g, '');
      if (digitsOnly.length >= 9 && digitsOnly.length <= 13) {
        const result = await this.linkByPhone(text, chatId);
        if (result.matched) {
          const childrenText =
            result.childNames.length > 0
              ? `\n👶 Biriktirilgan farzand(lar): <b>${escapeTgHtml(result.childNames.join(', '))}</b>`
              : '';
          await telegramClient.sendMessage(
            chatId,
            `✅ <b>Muvaffaqiyatli ulandingiz, ${escapeTgHtml(result.displayName)}!</b>${childrenText}\n\n📲 Endi barcha xabarlar shu Telegramga kelib turadi.`,
            { replyMarkup: buildMainMenuKeyboard(result.isDirectorOrStaff) }
          );
          return;
        }
      }

      await telegramClient.sendMessage(
        chatId,
        `🔗 Avval telefon raqamingizni tasdiqlang — pastdagi tugmani bosing:`,
        { replyMarkup: CONTACT_REQUEST_KEYBOARD }
      );
      return;
    }

    const kb = buildMainMenuKeyboard(actor.isStaff);

    // 4. Child status command
    if (text === '📊 Farzandim holati' || text === '/holat') {
      if (actor.children.length === 0) {
        await telegramClient.sendMessage(
          chatId,
          'Sizga biriktirilgan farzand topilmadi. Agar siz bog‘cha xodimi bo‘lsangiz 📈 Bugungi hisobot tugmasidan foydalaning.',
          { replyMarkup: kb }
        );
        return;
      }
      const { dateStr, monthStr } = getTashkentNow();
      const blocks: string[] = [];
      for (const child of actor.children) {
        const [todayAtt, monthPresent] = await Promise.all([
          prisma.attendance.findUnique({
            where: { childId_date: { childId: child.id, date: dateStr } },
          }),
          prisma.attendance.count({
            where: { childId: child.id, date: { startsWith: monthStr }, isPresent: true },
          }),
        ]);
        const lines = [
          `👶 <b>${escapeTgHtml(child.fullName)}</b> (${escapeTgHtml(child.group?.name || '')})`,
          todayAtt
            ? `• Bugun (${dateStr}): <b>${todayAtt.isPresent ? '✅ Keldi' : '❌ Kelmadi'}</b> | 🌡 ${todayAtt.temperature}°C (${escapeTgHtml(HEALTH_LABELS[todayAtt.healthStatus] || todayAtt.healthStatus)})`
            : `• Bugun (${dateStr}): hali davomat belgilanmagan`,
          `• Shu oyda qatnashgan kunlar: <b>${monthPresent} kun</b>`,
        ];
        if (todayAtt?.notes) lines.push(`• Izoh: <i>${escapeTgHtml(todayAtt.notes)}</i>`);
        if (child.allergies) lines.push(`• 🚨 Allergiya: <b>${escapeTgHtml(child.allergies)}</b>`);
        if (child.dislikedFoods) lines.push(`• ⚠️ Yoqtirmaydi: <b>${escapeTgHtml(child.dislikedFoods)}</b>`);
        blocks.push(lines.join('\n'));
      }
      await telegramClient.sendMessage(chatId, blocks.join('\n\n'), { replyMarkup: kb });
      return;
    }

    // 5. Daily menu command
    if (text === '🍽 Bugungi menyu' || text === '/menyu') {
      const tenantId = actor.children[0]?.tenantId || actor.users[0]?.tenantId;
      if (!tenantId) {
        await telegramClient.sendMessage(chatId, 'Bog‘cha ma’lumoti topilmadi.', { replyMarkup: kb });
        return;
      }
      const branchId = actor.children[0]?.branchId;
      let menus = await prisma.dailyMenu.findMany({
        where: { tenantId, ...(branchId ? { branchId } : {}) },
        include: { ingredients: { include: { item: { select: { name: true } } } } },
        orderBy: { createdAt: 'asc' },
      });
      if (menus.length === 0 && branchId) {
        menus = await prisma.dailyMenu.findMany({
          where: { tenantId },
          include: { ingredients: { include: { item: { select: { name: true } } } } },
          orderBy: { createdAt: 'asc' },
        });
      }
      if (menus.length === 0) {
        await telegramClient.sendMessage(chatId, '🍽 Hozircha kunlik taomnoma kiritilmagan.', {
          replyMarkup: kb,
        });
        return;
      }

      const menuLines = menus.map((m) => {
        const ings = m.ingredients.map((i) => i.item.name).join(', ');
        return `• <b>${escapeTgHtml(m.mealType)}</b> (${escapeTgHtml(m.time || '-')}) — <b>${escapeTgHtml(m.dishName)}</b>${ings ? `\n  <i>Masalliqlar: ${escapeTgHtml(ings)}</i>` : ''}`;
      });
      await telegramClient.sendMessage(
        chatId,
        `🍽 <b>Bugungi kunlik taomnoma:</b>\n\n${menuLines.join('\n\n')}`,
        { replyMarkup: kb }
      );
      return;
    }

    // 6. Payments & Accountant active bank cards
    if (text === '💳 To‘lov va Kartalar' || text === '/tolov') {
      const tenantId = actor.children[0]?.tenantId || actor.users[0]?.tenantId;
      if (!tenantId) return;
      const cards = await prisma.paymentCard.findMany({
        where: { tenantId, deletedAt: null, isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      });

      const sections: string[] = [];
      for (const child of actor.children) {
        const latest = await prisma.payment.findFirst({
          where: { tenantId, childId: child.id },
          orderBy: { createdAt: 'desc' },
        });
        const statusText = latest
          ? latest.status === 'paid'
            ? `✅ To‘langan (${formatMoney(latest.amount)})`
            : latest.status === 'pending'
              ? `⏳ Tekshirilmoqda (${formatMoney(latest.amount)})`
              : `⚠️ To‘lov kutilmoqda: <b>${formatMoney(latest.amount)}</b> (${latest.month})`
          : `Oylik tarif: <b>${formatMoney(child.monthlyFee)}</b>`;
        sections.push(`👶 <b>${escapeTgHtml(child.fullName)}</b>\n   ${statusText}`);
      }

      sections.push(
        `🏦 <b>To‘lov uchun faol bog‘cha kartalari:</b>\n${formatActiveCardsBlock(cards)}`,
        `📲 Chek yuklash: ${escapeTgHtml(buildCabinetUrl('/parent/payments'))}`
      );

      await telegramClient.sendMessage(chatId, sections.join('\n\n'), { replyMarkup: kb });
      return;
    }

    // 7. Pickup authorization
    if (text === '🚗 Olib ketish' || text === '/olibketish') {
      const { dateStr } = getTashkentNow();
      const childIds = actor.children.map((c) => c.id);
      if (childIds.length === 0) {
        await telegramClient.sendMessage(chatId, 'Farzandlar ro‘yxati bo‘sh.', { replyMarkup: kb });
        return;
      }
      const list = await prisma.pickupAuthorization.findMany({
        where: { childId: { in: childIds }, pickupDate: dateStr, status: { not: 'cancelled' } },
        include: { child: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      });
      if (list.length === 0) {
        await telegramClient.sendMessage(
          chatId,
          `🚗 Bugun (${dateStr}) uchun olib ketish ruxsatnomasi kiritilmagan.\n\nOta-ona kabinetida "+ Kim olib ketadi" tugmasi orqali bog‘chaga xabar yuborishingiz mumkin: ${escapeTgHtml(buildCabinetUrl('/parent'))}`,
          { replyMarkup: kb }
        );
        return;
      }
      const lines = list.map((p) => {
        const st = p.status === 'picked_up' ? '✅ Topshirilgan' : '🕒 Kutilmoqda';
        return `• <b>${escapeTgHtml(p.child.fullName)}</b> → ${escapeTgHtml(p.personName)} (${escapeTgHtml(p.relation)})\n  📞 ${escapeTgHtml(p.phone)} | ${st}`;
      });
      await telegramClient.sendMessage(
        chatId,
        `🚗 <b>Bugungi olib ketish ruxsatnomalari (${dateStr}):</b>\n\n${lines.join('\n\n')}`,
        { replyMarkup: kb }
      );
      return;
    }

    // 8. Director / Staff today's report
    if (text === '📈 Bugungi hisobot' || text === '/hisobot') {
      const manager = actor.users.find((u) =>
        ['director', 'direktor', 'accountant', 'hisobchi', 'teacher', 'tarbiyachi'].includes(
          (u.role?.slug || '').toLowerCase()
        )
      );
      if (!manager?.tenantId) {
        await telegramClient.sendMessage(chatId, 'Ushbu bo‘lim faqat bog‘cha rahbariyati/xodimlari uchun.', {
          replyMarkup: kb,
        });
        return;
      }
      const res = await this.sendDirectorDailySummary(manager.tenantId);
      if (!res.sentTelegram) {
        await telegramClient.sendMessage(
          chatId,
          `📊 Davomat: <b>${res.presentCount}/${res.totalChildren}</b> | Bugungi tushum: <b>${formatMoney(res.todayRevenue || 0)}</b>`,
          { replyMarkup: kb }
        );
      }
      return;
    }

    // Help / fallback
    await telegramClient.sendMessage(
      chatId,
      `ℹ️ <b>@furqat_kindergartenbot</b> yordam menyusi:\n\n• <b>📊 Farzandim holati</b> — bugungi keldi-ketdi va harorat\n• <b>🍽 Bugungi menyu</b> — kunlik ovqat menyusi\n• <b>💳 To‘lov va Kartalar</b> — qarz va hisobchi kartalari\n• <b>🚗 Olib ketish</b> — bugungi ruxsatnomalar\n\nShuningdek bog‘chadan barcha xabarlar avtomatik tarzda shu yerga kelib turadi.`,
      { replyMarkup: kb }
    );
  },

  // Polling & Scheduler lifecycle (managed by server.ts)
  _pollingActive: false,
  _pollOffset: 0,
  _schedulerTimer: null as NodeJS.Timeout | null,

  async startPolling() {
    if (!isTelegramConfigured()) {
      console.log('ℹ️ [TelegramBot] TELEGRAM_BOT_TOKEN berilmagan — bot polling o‘chirilgan.');
      return;
    }
    if (this._pollingActive) return;

    const me = await telegramClient.getMe();
    if (!me.ok) {
      console.warn('⚠️ [TelegramBot] getMe muvaffaqiyatsiz:', me.description);
      return;
    }

    console.log(`🤖 [TelegramBot] @${me.result?.username || getTelegramBotUsername()} ulandi (Long Polling).`);
    this._pollingActive = true;

    const loop = async () => {
      while (this._pollingActive) {
        try {
          const updatesRes = await telegramClient.getUpdates(this._pollOffset, 20);
          if (updatesRes.ok && Array.isArray(updatesRes.result)) {
            for (const upd of updatesRes.result) {
              this._pollOffset = Math.max(this._pollOffset, (upd.update_id || 0) + 1);
              if (upd.message) {
                await this.handleIncomingMessage(upd.message).catch((err) => {
                  console.error('[TelegramBot] Message handler error:', err);
                });
              }
            }
          } else {
            await new Promise((r) => setTimeout(r, 3000));
          }
        } catch (err) {
          console.error('[TelegramBot] Poll error:', err);
          await new Promise((r) => setTimeout(r, 4000));
        }
      }
    };

    void loop();
  },

  stopPolling() {
    this._pollingActive = false;
  },

  async runScheduledJobsTick() {
    if (!isTelegramConfigured()) return;
    const now = getTashkentNow();
    const tenants = await prisma.tenant.findMany({
      where: { deletedAt: null, status: { not: 'suspended' } },
      select: { id: true, features: true },
    });

    for (const tenant of tenants) {
      const f = (tenant.features as Record<string, any>) || {};
      if (!this.isTenantTelegramEnabled(f)) continue;

      // 1) Parent evening short report at 18:00 Tashkent
      if (
        now.hour >= 18 &&
        f.parentDailyReportEnabled !== false &&
        f.lastParentDailyReportDate !== now.dateStr
      ) {
        try {
          const attCount = await prisma.attendance.count({
            where: { tenantId: tenant.id, date: now.dateStr },
          });
          if (attCount > 0) {
            await this.sendParentEveningReports(tenant.id, now.dateStr);
            await prisma.tenant.update({
              where: { id: tenant.id },
              data: { features: { ...f, lastParentDailyReportDate: now.dateStr } },
            });
            f.lastParentDailyReportDate = now.dateStr;
          }
        } catch (err) {
          console.error('[TelegramCron] Parent report error:', err);
        }
      }

      // 2) Director daily summary at 19:00 Tashkent
      if (
        now.hour >= 19 &&
        f.directorDailySummaryEnabled !== false &&
        f.lastDirectorSummaryDate !== now.dateStr
      ) {
        try {
          await this.sendDirectorDailySummary(tenant.id, now.dateStr);
          await prisma.tenant.update({
            where: { id: tenant.id },
            data: { features: { ...f, lastDirectorSummaryDate: now.dateStr } },
          });
          f.lastDirectorSummaryDate = now.dateStr;
        } catch (err) {
          console.error('[TelegramCron] Director summary error:', err);
        }
      }

      // 3) Monthly debtor reminders on configured day (default 5th) after 09:00 Tashkent
      const reminderDay = Math.min(28, Math.max(1, Number(f.debtReminderDayOfMonth ?? 5)));
      if (
        f.autoRemindDebtors !== false &&
        now.dayOfMonth === reminderDay &&
        now.hour >= 9 &&
        f.lastDebtReminderMonth !== now.monthStr
      ) {
        try {
          await this.sendDebtRemindersForTenant(tenant.id, now.monthStr);
          await prisma.tenant.update({
            where: { id: tenant.id },
            data: { features: { ...f, lastDebtReminderMonth: now.monthStr } },
          });
        } catch (err) {
          console.error('[TelegramCron] Debt reminder error:', err);
        }
      }
    }
  },

  startScheduler() {
    if (this._schedulerTimer) return;
    this._schedulerTimer = setInterval(() => {
      void this.runScheduledJobsTick().catch((err) => {
        console.error('[TelegramCron] Tick error:', err);
      });
    }, 60 * 1000);
  },

  stopScheduler() {
    if (this._schedulerTimer) {
      clearInterval(this._schedulerTimer);
      this._schedulerTimer = null;
    }
  },
};
