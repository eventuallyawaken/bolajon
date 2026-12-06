import type { Request, Response, NextFunction } from 'express';
import { camerasService } from './cameras.service.js';

export const camerasController = {
  async getCameras(req: Request, res: Response, next: NextFunction) {
    try {
      const includeInactive =
        req.user?.role === 'director' || req.user?.role === 'direktor';
      const data = await camerasService.getStaffCameras(
        req.tenantId!,
        req.branchId,
        includeInactive
      );
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async createCamera(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await camerasService.createCamera(req.tenantId!, req.branchId, req.body);
      return res.status(201).json({
        success: true,
        message: 'Kamera muvaffaqiyatli qo‘shildi',
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  async updateCamera(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await camerasService.updateCamera(
        req.tenantId!,
        req.params.id as string,
        req.body
      );
      return res.status(200).json({
        success: true,
        message: 'Kamera ma’lumotlari yangilandi',
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  async deleteCamera(req: Request, res: Response, next: NextFunction) {
    try {
      await camerasService.deleteCamera(req.tenantId!, req.params.id as string);
      return res.status(200).json({
        success: true,
        message: 'Kamera o‘chirildi',
      });
    } catch (err) {
      next(err);
    }
  },
};
