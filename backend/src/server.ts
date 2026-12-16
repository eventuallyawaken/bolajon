import os from 'node:os';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/db.js';
import { billingService } from './modules/payments/billing.service.js';
import { telegramService } from './modules/telegram/telegram.service.js';
import { restoreAllDemoUsers } from './modules/auth/demoAccounts.js';

function getLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(nets)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        ips.push(entry.address);
      }
    }
  }
  return ips;
}

const app = createApp();

const primaryPort = env.PORT || 5000;

const server = app.listen(primaryPort, '0.0.0.0', () => {
  console.log(`🚀 [Bolajon ERP Backend] Server http://localhost:${primaryPort} da ishga tushdi`);
  for (const ip of getLanAddresses()) {
    console.log(`📱 [Mobil APK / LAN API] http://${ip}:${primaryPort}/api`);
  }
  console.log(`📦 Muhit: ${env.NODE_ENV}`);
});

// Also bind port 4000 as fallback so any requests targeting :4000 never fail with ERR_CONNECTION_REFUSED
let fallbackServer: any = null;
if (primaryPort !== 4000) {
  try {
    fallbackServer = app.listen(4000, '0.0.0.0', () => {
      console.log(`🚀 [Bolajon ERP Backend] Qo‘shimcha port 4000 ham http://0.0.0.0:4000 da ishga tushdi`);
    });
    fallbackServer.on('error', () => {
      // Ignore if port 4000 is used by another service
    });
  } catch {
    // Ignore
  }
}

// Automatic 1st-of-the-month invoicing check on startup & every hour
void billingService.runMonthlyAutoBillingCron().catch((err) => {
  console.error('[AutoBilling] Startup check error:', err);
});
const billingCronTimer = setInterval(() => {
  void billingService.runMonthlyAutoBillingCron().catch((err) => {
    console.error('[AutoBilling] Interval check error:', err);
  });
}, 60 * 60 * 1000);

// Start Telegram Bot long polling & scheduled reports/reminders
void telegramService.startPolling().catch((err) => {
  console.error('[TelegramBot] Startup error:', err);
});
telegramService.startScheduler();

// Periodically restore public demo credentials if a tester abandoned a session after editing them
const demoRestoreTimer = setInterval(() => {
  void restoreAllDemoUsers();
}, 30 * 60 * 1000);

const gracefulShutdown = async (signal: string) => {
  console.log(`\n🛑 [${signal}] Signali qabul qilindi. Server to‘xtatilmoqda...`);
  clearInterval(billingCronTimer);
  clearInterval(demoRestoreTimer);
  telegramService.stopPolling();
  telegramService.stopScheduler();
  server.close(async () => {
    if (fallbackServer) fallbackServer.close();
    console.log('🔒 HTTP server yopildi.');
    await prisma.$disconnect();
    console.log('💾 Ma’lumotlar bazasi ulanishi uzildi.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
