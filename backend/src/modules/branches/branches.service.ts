import { prisma } from '../../config/db.js';
import { NotFoundError } from '../../common/errors/AppError.js';
import { resolveHasBranches } from './branchPolicy.js';

export async function resolveDefaultBranchId(
  tenantId: string,
  preferredBranchId?: string | null
): Promise<string> {
  if (preferredBranchId) {
    const valid = await prisma.branch.findFirst({
      where: { id: preferredBranchId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (valid) return valid.id;
  }

  const active = await prisma.branch.findFirst({
    where: { tenantId, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (active) return active.id;

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { name: true, directorName: true, phone: true },
  });

  const restoredOrCreated = await prisma.branch.create({
    data: {
      tenantId,
      name: 'Asosiy filial',
      address: tenant?.name || 'Asosiy bino',
      managerName: tenant?.directorName || 'Direktor',
      phone: tenant?.phone || '+998 90 000 00 00',
      capacity: 150,
      groupsCount: 1,
      status: 'active',
    },
  });
  return restoredOrCreated.id;
}

export const branchesService = {
  async getBranchesWithMeta(tenantId: string) {
    const [tenant, branches] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { features: true } }),
      prisma.branch.findMany({
        where: { tenantId, deletedAt: null },
        include: {
          _count: {
            select: {
              children: { where: { deletedAt: null } },
              groups: { where: { deletedAt: null } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const items = branches.map((b) => ({
      id: b.id,
      name: b.name,
      address: b.address,
      manager: b.managerName,
      phone: b.phone,
      childrenCount: b._count.children,
      capacity: b.capacity,
      groupsCount: b.groupsCount || b._count.groups,
      status: b.status as 'active' | 'maintenance',
    }));

    return {
      branches: items,
      hasBranches: resolveHasBranches(tenant?.features, items),
    };
  },

  async getBranches(tenantId: string) {
    const res = await this.getBranchesWithMeta(tenantId);
    return res.branches;
  },

  async createBranch(tenantId: string, input: {
    name: string;
    address: string;
    manager: string;
    phone: string;
    capacity: number;
    groupsCount?: number;
    status?: 'active' | 'maintenance';
  }) {
    const branch = await prisma.branch.create({
      data: {
        tenantId,
        name: input.name,
        address: input.address,
        managerName: input.manager,
        phone: input.phone,
        capacity: input.capacity,
        groupsCount: input.groupsCount || 1,
        status: input.status || 'active',
      },
    });

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { features: true },
    });
    const prevFeatures = (tenant?.features as Record<string, any>) || {};
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { features: { ...prevFeatures, hasCustomBranches: true } },
    });

    return {
      id: branch.id,
      name: branch.name,
      address: branch.address,
      manager: branch.managerName,
      phone: branch.phone,
      childrenCount: 0,
      capacity: branch.capacity,
      groupsCount: branch.groupsCount,
      status: branch.status as 'active' | 'maintenance',
    };
  },

  async updateBranch(tenantId: string, id: string, input: {
    name?: string;
    address?: string;
    manager?: string;
    phone?: string;
    capacity?: number;
    groupsCount?: number;
    status?: 'active' | 'maintenance';
  }) {
    const existing = await prisma.branch.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Filial topilmadi');

    const updated = await prisma.branch.update({
      where: { id },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.address && { address: input.address }),
        ...(input.manager && { managerName: input.manager }),
        ...(input.phone && { phone: input.phone }),
        ...(input.capacity && { capacity: input.capacity }),
        ...(input.groupsCount && { groupsCount: input.groupsCount }),
        ...(input.status && { status: input.status }),
      },
      include: {
        _count: {
          select: {
            children: { where: { deletedAt: null } },
            groups: { where: { deletedAt: null } },
          },
        },
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      address: updated.address,
      manager: updated.managerName,
      phone: updated.phone,
      childrenCount: updated._count.children,
      capacity: updated.capacity,
      groupsCount: updated.groupsCount || updated._count.groups,
      status: updated.status as 'active' | 'maintenance',
    };
  },

  async deleteBranch(tenantId: string, id: string) {
    const existing = await prisma.branch.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Filial topilmadi');

    await prisma.branch.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'maintenance' },
    });

    const [tenant, remaining] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { features: true } }),
      prisma.branch.findMany({
        where: { tenantId, deletedAt: null },
        select: { id: true, name: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (remaining.length > 0) {
      const fallbackBranchId = remaining[0].id;
      await prisma.$transaction([
        prisma.group.updateMany({ where: { tenantId, branchId: id }, data: { branchId: fallbackBranchId } }),
        prisma.child.updateMany({ where: { tenantId, branchId: id }, data: { branchId: fallbackBranchId } }),
        prisma.user.updateMany({ where: { tenantId, branchId: id }, data: { branchId: fallbackBranchId } }),
        prisma.paymentCard.updateMany({ where: { tenantId, branchId: id }, data: { branchId: fallbackBranchId } }),
        prisma.camera.updateMany({ where: { tenantId, branchId: id }, data: { branchId: fallbackBranchId } }),
      ]);
    }

    if (
      remaining.length === 0 ||
      (remaining.length === 1 &&
        (remaining[0].id === 'branch-chilonzor' || remaining[0].name === 'Asosiy filial'))
    ) {
      const prevFeatures = (tenant?.features as Record<string, any>) || {};
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { features: { ...prevFeatures, hasCustomBranches: false } },
      });
    }

    return { id, success: true };
  },
};
