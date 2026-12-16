import { Router } from 'express';
import { handoverController } from './handover.controller.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import { requireAuth } from '../../common/middlewares/auth.middleware.js';
import { requireTenant } from '../../common/middlewares/tenant.middleware.js';
import { requireRole } from '../../common/middlewares/rbac.middleware.js';
import {
  completeHandoverSchema,
  handoverQueueQuerySchema,
  saveBatchHandoverSchema,
  updateHandoverNoteSchema,
} from './handover.schema.js';

const router = Router();

router.use(requireAuth, requireTenant, requireRole('director', 'teacher'));

router.get('/', validate(handoverQueueQuerySchema), handoverController.getQueue);
router.post('/complete', validate(completeHandoverSchema), handoverController.completeHandover);
router.post('/save', validate(saveBatchHandoverSchema), handoverController.saveBatch);
router.patch('/:id/note', validate(updateHandoverNoteSchema), handoverController.updateNote);

export default router;
