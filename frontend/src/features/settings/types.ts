export interface KindergartenSettings {
  orgName: string;
  stir: string;
  directorName: string;
  phone: string;
  email: string;
  address: string;
  monthlyFee: number;
  bankAccount: string;
  mfo: string;
  bankName: string;
  smsNotificationsEnabled: boolean;
  morningCheckStrict: boolean;
  autoRemindDebtors: boolean;
  autoInvoiceOnFirstDay: boolean;
  sickDayDeductionEnabled: boolean;
  sickDayDeductionMode: 'auto_daily' | 'fixed_amount';
  sickDayFixedAmount: number;
  billingWorkDaysPerMonth: number;
  telegramBotEnabled: boolean;
  debtReminderDayOfMonth: number;
  directorDailySummaryEnabled: boolean;
  parentDailyReportEnabled: boolean;
  smsProviderMode: 'telegram_fallback' | 'external_sms';
  telegramBotConfigured?: boolean;
  telegramBotUsername?: string;
  camerasEnabled?: boolean;
  hideCamerasOnWeekends?: boolean;
}
