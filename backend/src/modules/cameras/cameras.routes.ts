import { Router } from 'express';
import { camerasController } from './cameras.controller.js';
import { requireAuth } from '../../common/middlewares/auth.middleware.js';
import { requireTenant } from '../../common/middlewares/tenant.middleware.js';
import { requireRole } from '../../common/middlewares/rbac.middleware.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import {
  createCameraSchema,
  updateCameraSchema,
  deleteCameraSchema,
} from './cameras.schema.js';

const router = Router();

router.use(requireAuth, requireTenant);

router.get('/', requireRole('director', 'teacher', 'nurse', 'guard'), camerasController.getCameras);
router.post('/', requireRole('director'), validate(createCameraSchema), camerasController.createCamera);
router.patch('/:id', requireRole('director'), validate(updateCameraSchema), camerasController.updateCamera);
router.delete('/:id', requireRole('director'), validate(deleteCameraSchema), camerasController.deleteCamera);

export default router;
