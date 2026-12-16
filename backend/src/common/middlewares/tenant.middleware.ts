import type { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { prisma } from '../../config/db.js';
import { resolveHasBranches } from '../../modules/branches/branchPolicy.js';

export const requireTenant = async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  // Superadmins can bypass tenant requirement or use tenant header for impersonation
  if (req.user.role === 'superadmin') {
    const headerTenant = req.headers['x-tenant-id'] as string;
    if (headerTenant) {
      req.tenantId = headerTenant;
    }
    return next();
  }

  const tenantId = req.user.tenantId;
  if (!tenantId) {
    throw new ForbiddenError('Bog‘cha (Tenant) ma’lumotlari topilmadi');
  }

  // Check if tenant is active & inspect active branches
  const [tenant, activeBranches] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, status: true, expiresAt: true, features: true },
    }),
    prisma.branch.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  if (!tenant) {
    throw new ForbiddenError('Bog‘cha tizimda mavjud emas');
  }

  if (tenant.status === 'suspended') {
    throw new ForbiddenError('Ushbu bog‘chaning obunasi to‘xtatilgan (Suspended). Iltimos, to‘lovni amalga oshiring.');
  }

  req.tenantId = tenant.id;

  const activeBranchIds = new Set(activeBranches.map((b) => b.id));
  if (req.branchId && !activeBranchIds.has(req.branchId)) {
    req.branchId = undefined;
  }

  const hasBranches = resolveHasBranches(tenant.features, activeBranches);
  const headerBranch = (req.headers['x-branch-id'] as string | undefined)?.trim();
  const userRole = String(req.user.role || '').toLowerCase().trim();
  const canSwitchBranch = ['director', 'direktor', 'accountant', 'hisobchi'].includes(userRole);

  if (!hasBranches && activeBranches.length <= 1) {
    // Single-kindergarten mode: never hide records behind a stale or deleted branch ID
    req.branchId = undefined;
  } else if (canSwitchBranch) {
    if (headerBranch && activeBranchIds.has(headerBranch)) {
      req.branchId = headerBranch;
    } else if (!req.branchId && activeBranches[0]) {
      req.branchId = activeBranches[0].id;
    }
  } else if (!req.branchId && activeBranches[0]) {
    req.branchId = activeBranches[0].id;
  }

  next();
};
