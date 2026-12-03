import { Router } from 'express';
import { telegramController } from './telegram.controller.js';
import { requireAuth } from '../../common/middlewares/auth.middleware.js';
import { requireTenant } from '../../common/middlewares/tenant.middleware.js';
import { requireRole } from '../../common/middlewares/rbac.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/status', telegramController.getStatus);
router.post('/link-token', telegramController.regenerateToken);
router.post('/unlink', telegramController.unlink);
router.post('/test', telegramController.sendTest);
router.post(
  '/director-summary',
  requireTenant,
  requireRole('director', 'accountant'),
  telegramController.sendDirectorSummary
);
router.post(
  '/daily-reports',
  requireTenant,
  requireRole('director', 'teacher'),
  telegramController.sendDailyReports
);

export default router;
