import { prisma } from '../../config/db.js';
import { NotFoundError } from '../../common/errors/AppError.js';
import { billingService, extractBillingConfig } from '../payments/billing.service.js';
import { telegramService } from '../telegram/telegram.service.js';
import { extractCameraConfig } from '../cameras/cameraPolicy.js';

function extractMessagingConfig(featuresRaw: unknown) {
  const f = (featuresRaw as Record<string, any>) || {};
  return {
    telegramBotEnabled: f.telegramBotEnabled !== undefined ? Boolean(f.telegramBotEnabled) : true,
    debtReminderDayOfMonth: Math.min(28, Math.max(1, Number(f.debtReminderDayOfMonth ?? 5))),
    directorDailySummaryEnabled:
      f.directorDailySummaryEnabled !== undefined ? Boolean(f.directorDailySummaryEnabled) : true,
    parentDailyReportEnabled:
      f.parentDailyReportEnabled !== undefined ? Boolean(f.parentDailyReportEnabled) : true,
    smsProviderMode: (f.smsProviderMode === 'external_sms' ? 'external_sms' : 'telegram_fallback') as
      | 'telegram_fallback'
      | 'external_sms',
    telegramBotConfigured: telegramService.isConfigured(),
    telegramBotUsername: telegramService.getBotUsername(),
  };
}

export const settingsService = {
  async getSettings(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundError('Bog‘cha topilmadi');

    const features = (tenant.features as Record<string, any>) || {};
    const billingCfg = extractBillingConfig(features);

    return {
      orgName: tenant.name || 'Bolajon Ziyo MCHJ (Xususiy MTT)',
      stir: features.stir || '309876543',
      directorName: tenant.directorName || 'Dilnoza Murodova',
      phone: tenant.phone || '+998 90 123 45 67',
      email: tenant.email || 'info@bolajon-ziyo.uz',
      address: features.address || 'Toshkent sh., Chilonzor tumani, 9-mavze, 24-uy',
      monthlyFee: features.monthlyFee !== undefined ? Number(features.monthlyFee) : 1800000,
      bankAccount: features.bankAccount || '20208000900123456001',
      mfo: features.mfo || '00401',
      bankName: features.bankName || 'O‘zmilliybank Chilonzor filiali',
      smsNotificationsEnabled: features.smsNotificationsEnabled !== undefined ? Boolean(features.smsNotificationsEnabled) : true,
      morningCheckStrict: features.morningCheckStrict !== undefined ? Boolean(features.morningCheckStrict) : true,
      autoRemindDebtors: features.autoRemindDebtors !== undefined ? Boolean(features.autoRemindDebtors) : true,
      ...billingCfg,
      ...extractMessagingConfig(features),
      ...extractCameraConfig(features),
    };
  },

  async updateSettings(tenantId: string, input: {
    orgName?: string;
    stir?: string;
    directorName?: string;
    phone?: string;
    email?: string;
    address?: string;
    monthlyFee?: number;
    bankAccount?: string;
    mfo?: string;
    bankName?: string;
    smsNotificationsEnabled?: boolean;
    morningCheckStrict?: boolean;
    autoRemindDebtors?: boolean;
    autoInvoiceOnFirstDay?: boolean;
    sickDayDeductionEnabled?: boolean;
    sickDayDeductionMode?: 'auto_daily' | 'fixed_amount';
    sickDayFixedAmount?: number;
    billingWorkDaysPerMonth?: number;
    telegramBotEnabled?: boolean;
    debtReminderDayOfMonth?: number;
    directorDailySummaryEnabled?: boolean;
    parentDailyReportEnabled?: boolean;
    smsProviderMode?: 'telegram_fallback' | 'external_sms';
    camerasEnabled?: boolean;
    hideCamerasOnWeekends?: boolean;
  }) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundError('Bog‘cha topilmadi');

    const prevFeatures = (tenant.features as Record<string, any>) || {};
    const updatedFeatures = {
      ...prevFeatures,
      ...(input.stir !== undefined && { stir: input.stir }),
      ...(input.address !== undefined && { address: input.address }),
      ...(input.monthlyFee !== undefined && { monthlyFee: input.monthlyFee }),
      ...(input.bankAccount !== undefined && { bankAccount: input.bankAccount }),
      ...(input.mfo !== undefined && { mfo: input.mfo }),
      ...(input.bankName !== undefined && { bankName: input.bankName }),
      ...(input.smsNotificationsEnabled !== undefined && { smsNotificationsEnabled: input.smsNotificationsEnabled }),
      ...(input.morningCheckStrict !== undefined && { morningCheckStrict: input.morningCheckStrict }),
      ...(input.autoRemindDebtors !== undefined && { autoRemindDebtors: input.autoRemindDebtors }),
      ...(input.autoInvoiceOnFirstDay !== undefined && { autoInvoiceOnFirstDay: input.autoInvoiceOnFirstDay }),
      ...(input.sickDayDeductionEnabled !== undefined && { sickDayDeductionEnabled: input.sickDayDeductionEnabled }),
      ...(input.sickDayDeductionMode !== undefined && { sickDayDeductionMode: input.sickDayDeductionMode }),
      ...(input.sickDayFixedAmount !== undefined && { sickDayFixedAmount: input.sickDayFixedAmount }),
      ...(input.billingWorkDaysPerMonth !== undefined && { billingWorkDaysPerMonth: input.billingWorkDaysPerMonth }),
      ...(input.telegramBotEnabled !== undefined && { telegramBotEnabled: input.telegramBotEnabled }),
      ...(input.debtReminderDayOfMonth !== undefined && { debtReminderDayOfMonth: input.debtReminderDayOfMonth }),
      ...(input.directorDailySummaryEnabled !== undefined && { directorDailySummaryEnabled: input.directorDailySummaryEnabled }),
      ...(input.parentDailyReportEnabled !== undefined && { parentDailyReportEnabled: input.parentDailyReportEnabled }),
      ...(input.smsProviderMode !== undefined && { smsProviderMode: input.smsProviderMode }),
      ...(input.camerasEnabled !== undefined && { camerasEnabled: input.camerasEnabled }),
      ...(input.hideCamerasOnWeekends !== undefined && { hideCamerasOnWeekends: input.hideCamerasOnWeekends }),
    };

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(input.orgName && { name: input.orgName }),
        ...(input.directorName && { directorName: input.directorName }),
        ...(input.phone && { phone: input.phone }),
        ...(input.email !== undefined && { email: input.email }),
        features: updatedFeatures,
      },
    });

    // Dynamically recalculate current month's open auto-invoices whenever sick-day settings change
    if (
      input.sickDayDeductionEnabled !== undefined ||
      input.sickDayDeductionMode !== undefined ||
      input.sickDayFixedAmount !== undefined ||
      input.billingWorkDaysPerMonth !== undefined
    ) {
      await billingService.recalculateTenantInvoices(tenantId);
    }

    const billingCfg = extractBillingConfig(updatedFeatures);

    return {
      orgName: updated.name,
      stir: updatedFeatures.stir,
      directorName: updated.directorName || '',
      phone: updated.phone || '',
      email: updated.email || '',
      address: updatedFeatures.address,
      monthlyFee: Number(updatedFeatures.monthlyFee),
      bankAccount: updatedFeatures.bankAccount,
      mfo: updatedFeatures.mfo,
      bankName: updatedFeatures.bankName,
      smsNotificationsEnabled: updatedFeatures.smsNotificationsEnabled,
      morningCheckStrict: updatedFeatures.morningCheckStrict,
      autoRemindDebtors: updatedFeatures.autoRemindDebtors,
      ...billingCfg,
      ...extractMessagingConfig(updatedFeatures),
      ...extractCameraConfig(updatedFeatures),
    };
  },
};
