import type { Request, Response, NextFunction } from 'express';
import { telegramService } from './telegram.service.js';

export const telegramController = {
  async getStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await telegramService.getStatusForUser(
        req.tenantId || null,
        req.user!.userId
      );
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async regenerateToken(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await telegramService.regenerateLinkToken(req.user!.userId);
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async unlink(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await telegramService.unlinkUser(req.tenantId || null, req.user!.userId);
      return res.status(200).json({
        success: true,
        message: 'Telegram bog‘lanishi uzildi',
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  async sendTest(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await telegramService.sendTestMessage(req.tenantId || null, req.user!.userId);
      return res.status(result.ok ? 200 : 400).json({
        success: result.ok,
        message: result.message,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  async sendDirectorSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await telegramService.sendDirectorDailySummary(
        req.tenantId!,
        req.body?.date as string | undefined
      );
      return res.status(200).json({
        success: true,
        message:
          result.sentTelegram > 0
            ? `Direktor svodkasi Telegramga yuborildi (${result.sentTelegram} ta chat)`
            : 'Veb bildirishnoma yaratildi (Direktor Telegrami hali ulanmagan)',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  async sendDailyReports(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await telegramService.sendParentEveningReports(
        req.tenantId!,
        req.body?.date as string | undefined
      );
      return res.status(200).json({
        success: true,
        message: `${result.sentTelegram} ta ota-onaga kunlik hisobot Telegramdan yuborildi`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },
};
