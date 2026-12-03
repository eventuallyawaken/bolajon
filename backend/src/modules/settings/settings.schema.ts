import { z } from 'zod';

export const updateSettingsSchema = z.object({
  body: z.object({
    orgName: z.string().min(2).optional(),
    stir: z.string().optional(),
    directorName: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().optional(),
    monthlyFee: z.number().min(0).optional(),
    bankAccount: z.string().optional(),
    mfo: z.string().optional(),
    bankName: z.string().optional(),
    smsNotificationsEnabled: z.boolean().optional(),
    morningCheckStrict: z.boolean().optional(),
    autoRemindDebtors: z.boolean().optional(),
    autoInvoiceOnFirstDay: z.boolean().optional(),
    sickDayDeductionEnabled: z.boolean().optional(),
    sickDayDeductionMode: z.enum(['auto_daily', 'fixed_amount']).optional(),
    sickDayFixedAmount: z.number().min(0).optional(),
    billingWorkDaysPerMonth: z.number().int().min(15).max(31).optional(),
    telegramBotEnabled: z.boolean().optional(),
    debtReminderDayOfMonth: z.number().int().min(1).max(28).optional(),
    directorDailySummaryEnabled: z.boolean().optional(),
    parentDailyReportEnabled: z.boolean().optional(),
    smsProviderMode: z.enum(['telegram_fallback', 'external_sms']).optional(),
  }),
});
