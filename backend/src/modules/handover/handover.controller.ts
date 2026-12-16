import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/db.js';
import { handoverService } from './handover.service.js';

export const handoverController = {
  async getQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const groupId = (req.query.groupId as string) || 'all';
      const date = (req.query.date as string) || undefined;
      const branchId = (req.query.branchId as string) || req.branchId;

      const data = await handoverService.getHandoverQueue(tenantId, {
        groupId,
        date,
        branchId,
      });
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async completeHandover(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const actor = req.user?.userId
        ? await prisma.user.findUnique({ where: { id: req.user.userId }, select: { fullName: true } })
        : null;

      const data = await handoverService.completeHandover(
        tenantId,
        req.user!.userId,
        actor?.fullName || 'Tarbiyachi',
        req.body
      );

      return res.status(200).json({
        success: true,
        message: 'Bola topshirilgani saqlandi va ota-onaga xabar yuborildi!',
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  async updateNote(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await handoverService.updateHandoverNote(
        req.tenantId!,
        req.params.id as string,
        req.body
      );
      return res.status(200).json({
        success: true,
        message: 'Topshirish izohi yangilandi!',
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  async saveBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = req.tenantId!;
      const actor = req.user?.userId
        ? await prisma.user.findUnique({ where: { id: req.user.userId }, select: { fullName: true } })
        : null;

      const data = await handoverService.saveBatchHandover(
        tenantId,
        req.user!.userId,
        actor?.fullName || 'Tarbiyachi',
        req.body
      );

      return res.status(200).json({
        success: true,
        message: 'Bolani topshirish ma’lumotlari saqlandi!',
        data,
      });
    } catch (err) {
      next(err);
    }
  },
};
