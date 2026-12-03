import { prisma } from '../../config/db.js';
import { notificationsService } from '../notifications/notifications.service.js';

export type SickDayDeductionMode = 'auto_daily' | 'fixed_amount';

export interface BillingConfig {
  autoInvoiceOnFirstDay: boolean;
  sickDayDeductionEnabled: boolean;
  sickDayDeductionMode: SickDayDeductionMode;
  sickDayFixedAmount: number;
  billingWorkDaysPerMonth: number;
}

const UZ_MONTH_NAMES = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export function extractBillingConfig(featuresRaw: unknown): BillingConfig {
  const f = (featuresRaw as Record<string, any>) || {};
  return {
    autoInvoiceOnFirstDay: f.autoInvoiceOnFirstDay !== undefined ? Boolean(f.autoInvoiceOnFirstDay) : true,
    sickDayDeductionEnabled:
      f.sickDayDeductionEnabled !== undefined ? Boolean(f.sickDayDeductionEnabled) : true,
    sickDayDeductionMode: f.sickDayDeductionMode === 'fixed_amount' ? 'fixed_amount' : 'auto_daily',
    sickDayFixedAmount: Math.max(0, Math.round(Number(f.sickDayFixedAmount ?? 35000))),
    billingWorkDaysPerMonth: Math.min(
      31,
      Math.max(15, Math.round(Number(f.billingWorkDaysPerMonth ?? 22)))
    ),
  };
}

export function formatBillingMonthLabel(billingMonth: string): string {
  const [yStr, mStr] = billingMonth.split('-');
  const mIdx = Number(mStr) - 1;
  if (mIdx >= 0 && mIdx < 12 && yStr) {
    return `${UZ_MONTH_NAMES[mIdx]} ${yStr}`;
  }
  return billingMonth;
}

export function resolveBillingMonth(monthLabel?: string, periodStart?: string): string {
  if (periodStart && /^\d{4}-\d{2}-\d{2}/.test(periodStart)) {
    return periodStart.slice(0, 7);
  }
  if (monthLabel) {
    const isoMatch = monthLabel.match(/(\d{4}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const lower = monthLabel.toLowerCase();
    for (let i = 0; i < UZ_MONTH_NAMES.length; i++) {
      if (lower.includes(UZ_MONTH_NAMES[i].toLowerCase())) {
        const yearMatch = monthLabel.match(/\b(20\d{2})\b/);
        const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
        return `${year}-${String(i + 1).padStart(2, '0')}`;
      }
    }
  }
  return new Date().toISOString().slice(0, 7);
}

export function isQualifyingSickAbsence(att: {
  isPresent: boolean;
  status: string;
  healthStatus: string;
}): boolean {
  if (att.isPresent) return false;
  if (att.status === 'excused') return true;
  return ['flu', 'fever', 'quarantine', 'cold', 'complaint'].includes(att.healthStatus);
}

export async function calculateChildMonthAdjustment(
  tenantId: string,
  childId: string,
  monthlyFee: number,
  billingMonth: string,
  cfg: BillingConfig
) {
  const monthAttendances = await prisma.attendance.findMany({
    where: {
      tenantId,
      childId,
      date: { startsWith: billingMonth },
    },
    select: { isPresent: true, status: true, healthStatus: true },
  });

  const excusedDaysCount = monthAttendances.filter(isQualifyingSickAbsence).length;
  const baseAmount = Math.max(0, Math.round(monthlyFee));

  if (!cfg.sickDayDeductionEnabled) {
    return {
      baseAmount,
      excusedDaysCount,
      deductionPerDay: 0,
      deductionAmount: 0,
      finalAmount: baseAmount,
      deductionReason:
        excusedDaysCount > 0 ? 'Kasallik chegirmasi direktor tomonidan o‘chirilgan' : null,
    };
  }

  const deductionPerDay =
    cfg.sickDayDeductionMode === 'fixed_amount'
      ? cfg.sickDayFixedAmount
      : Math.round(baseAmount / cfg.billingWorkDaysPerMonth);

  const deductionAmount = Math.min(baseAmount, Math.max(0, excusedDaysCount * deductionPerDay));
  const finalAmount = Math.max(0, baseAmount - deductionAmount);
  const deductionReason =
    excusedDaysCount > 0 && deductionAmount > 0
      ? `${excusedDaysCount} kun kasal/sababli × ${deductionPerDay.toLocaleString('ru-RU')} so‘m (Pereraschyot)`
      : null;

  return {
    baseAmount,
    excusedDaysCount,
    deductionPerDay,
    deductionAmount,
    finalAmount,
    deductionReason,
  };
}

export const billingService = {
  async recalculateChildMonthlyInvoice(
    tenantId: string,
    childId: string,
    billingMonth: string
  ) {
    const [tenant, child, openInvoice] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { features: true } }),
      prisma.child.findFirst({
        where: { id: childId, tenantId, deletedAt: null },
        select: { id: true, fullName: true, monthlyFee: true },
      }),
      prisma.payment.findFirst({
        where: {
          tenantId,
          childId,
          billingMonth,
          isAutoInvoice: true,
          status: 'overdue',
        },
      }),
    ]);

    if (!tenant || !child || !openInvoice) return null;

    const cfg = extractBillingConfig(tenant.features);
    const adj = await calculateChildMonthAdjustment(
      tenantId,
      child.id,
      Number(child.monthlyFee),
      billingMonth,
      cfg
    );

    const updated = await prisma.payment.update({
      where: { id: openInvoice.id },
      data: {
        amount: BigInt(adj.finalAmount),
        baseAmount: BigInt(adj.baseAmount),
        excusedDaysCount: adj.excusedDaysCount,
        deductionPerDay: BigInt(adj.deductionPerDay),
        deductionAmount: BigInt(adj.deductionAmount),
        deductionReason: adj.deductionReason,
      },
    });

    if (adj.deductionAmount !== Number(openInvoice.deductionAmount) && adj.deductionAmount > 0) {
      await notificationsService.notifyChildParents(tenantId, child.id, {
        title: `To‘lov qayta hisoblandi: ${child.fullName}`,
        message: `${formatBillingMonthLabel(billingMonth)} uchun ${adj.excusedDaysCount} kun sababli/kasallik (-${adj.deductionAmount.toLocaleString()} so‘m) chegirildi. Yangi summa: ${adj.finalAmount.toLocaleString()} so‘m.`,
        type: 'info',
        link: '/parent/payments',
        category: 'payment',
      });
    }

    return updated;
  },

  async recalculateTenantInvoices(tenantId: string, targetBillingMonth?: string) {
    const openInvoices = await prisma.payment.findMany({
      where: {
        tenantId,
        ...(targetBillingMonth ? { billingMonth: targetBillingMonth } : {}),
        isAutoInvoice: true,
        status: 'overdue',
      },
      select: { childId: true, billingMonth: true },
    });

    let updatedCount = 0;
    for (const inv of openInvoices) {
      const bm = inv.billingMonth || targetBillingMonth || new Date().toISOString().slice(0, 7);
      const res = await this.recalculateChildMonthlyInvoice(tenantId, inv.childId, bm);
      if (res) updatedCount += 1;
    }

    return {
      billingMonth: targetBillingMonth || new Date().toISOString().slice(0, 7),
      updatedCount,
    };
  },

  async generateMonthlyInvoicesForTenant(
    tenantId: string,
    targetBillingMonth?: string,
    options: { respectScheduleSetting?: boolean } = {}
  ) {
    const billingMonth = targetBillingMonth || new Date().toISOString().slice(0, 7);
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, status: true, features: true, deletedAt: true },
    });
    if (!tenant || tenant.deletedAt || tenant.status === 'suspended') {
      return { billingMonth, createdCount: 0, updatedCount: 0, skipped: true };
    }

    const cfg = extractBillingConfig(tenant.features);
    if (options.respectScheduleSetting && !cfg.autoInvoiceOnFirstDay) {
      return { billingMonth, createdCount: 0, updatedCount: 0, skipped: true };
    }

    const activeChildren = await prisma.child.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      select: { id: true, branchId: true, fullName: true, monthlyFee: true },
    });

    const existingPayments = await prisma.payment.findMany({
      where: {
        tenantId,
        billingMonth,
        OR: [{ isAutoInvoice: true }, { status: 'paid' }],
      },
      select: { childId: true },
    });
    const coveredChildIds = new Set(existingPayments.map((p) => p.childId));

    const monthLabel = formatBillingMonthLabel(billingMonth);
    const now = new Date();
    let createdCount = 0;

    for (const child of activeChildren) {
      if (coveredChildIds.has(child.id)) continue;

      const adj = await calculateChildMonthAdjustment(
        tenantId,
        child.id,
        Number(child.monthlyFee),
        billingMonth,
        cfg
      );

      const rand = Math.floor(Math.random() * 9000) + 1000;
      const monthCompact = billingMonth.replace('-', '');

      await prisma.payment.create({
        data: {
          tenantId,
          branchId: child.branchId,
          childId: child.id,
          transactionId: `INV-${monthCompact}-${child.id.slice(0, 6)}-${rand}`,
          receiptNumber: `INV-${monthCompact}-${rand}`,
          amount: BigInt(adj.finalAmount),
          baseAmount: BigInt(adj.baseAmount),
          excusedDaysCount: adj.excusedDaysCount,
          deductionPerDay: BigInt(adj.deductionPerDay),
          deductionAmount: BigInt(adj.deductionAmount),
          deductionReason: adj.deductionReason,
          billingMonth,
          isAutoInvoice: true,
          month: monthLabel,
          method: 'invoice',
          status: 'overdue',
          paidAt: null,
        },
      });

      await notificationsService.notifyChildParents(tenantId, child.id, {
        title: `${monthLabel} uchun oylik to‘lov hisobi`,
        message:
          adj.deductionAmount > 0
            ? `${child.fullName} uchun ${monthLabel} to‘lovi ${adj.finalAmount.toLocaleString()} so‘m (${adj.excusedDaysCount} kun chegirma bilan) shakllantirildi.`
            : `${child.fullName} uchun ${monthLabel} to‘lovi ${adj.finalAmount.toLocaleString()} so‘m miqdorida yozildi.`,
        type: 'info',
        link: '/parent/payments',
        category: 'payment',
      });

      createdCount += 1;
    }

    // Recalculate any existing open invoices too
    const recalc = await this.recalculateTenantInvoices(tenantId, billingMonth);

    // Record lastAutoBilledMonth
    const prevFeatures = (tenant.features as Record<string, any>) || {};
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        features: {
          ...prevFeatures,
          lastAutoBilledMonth: billingMonth,
          lastAutoBilledAt: now.toISOString(),
        },
      },
    });

    if (createdCount > 0) {
      await notificationsService.createNotification(tenantId, {
        title: `${monthLabel} avtomatik hisob-fakturalar yaratildi`,
        message: `${createdCount} ta faol tarbiyalanuvchi uchun oylik to‘lov hisoblari shakllantirildi.`,
        type: 'info',
        targetRole: 'accountant',
        link: '/payments',
        category: 'payment',
      });
    }

    return {
      billingMonth,
      createdCount,
      updatedCount: recalc.updatedCount,
      skipped: false,
    };
  },

  async runMonthlyAutoBillingCron(): Promise<void> {
    const now = new Date();
    // Runs on the 1st of every month automatically; idempotent via lastAutoBilledMonth + DB uniqueness checks
    if (now.getDate() !== 1) return;

    const currentMonth = now.toISOString().slice(0, 7);
    const tenants = await prisma.tenant.findMany({
      where: { deletedAt: null, status: { not: 'suspended' } },
      select: { id: true, features: true },
    });

    for (const t of tenants) {
      const f = (t.features as Record<string, any>) || {};
      if (f.lastAutoBilledMonth === currentMonth) continue;
      try {
        await this.generateMonthlyInvoicesForTenant(t.id, currentMonth, {
          respectScheduleSetting: true,
        });
      } catch (err) {
        console.error(`[AutoBilling] Tenant ${t.id} error:`, err);
      }
    }
  },

  async settleOpenInvoiceOnPayment(
    tx: any,
    tenantId: string,
    childId: string,
    settledByPaymentId: string,
    billingMonth?: string
  ) {
    const openInvoice = await tx.payment.findFirst({
      where: {
        tenantId,
        childId,
        id: { not: settledByPaymentId },
        isAutoInvoice: true,
        status: 'overdue',
        ...(billingMonth ? { billingMonth } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });

    if (!openInvoice) return null;

    await tx.payment.update({
      where: { id: openInvoice.id },
      data: {
        status: 'settled',
        linkedPaymentId: settledByPaymentId,
        reviewedAt: new Date(),
      },
    });

    return openInvoice;
  },
};
