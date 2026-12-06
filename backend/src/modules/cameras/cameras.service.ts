import { prisma } from '../../config/db.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { extractCameraConfig, getTashkentWeekendStatus } from './cameraPolicy.js';

export interface CameraInput {
  name: string;
  location?: string | null;
  streamUrl: string;
  streamType?: 'hls' | 'video' | 'mjpeg' | 'iframe';
  groupId?: string | null;
  branchId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

function serializeCamera(c: any) {
  return {
    id: c.id,
    tenantId: c.tenantId,
    branchId: c.branchId || null,
    branchName: c.branch?.name || null,
    groupId: c.groupId || null,
    groupName: c.group?.name || null,
    name: c.name,
    location: c.location || '',
    streamUrl: c.streamUrl,
    streamType: c.streamType || 'hls',
    isActive: Boolean(c.isActive),
    sortOrder: Number(c.sortOrder ?? 0),
    createdAt: c.createdAt.toISOString(),
  };
}

async function resolveScopeIds(tenantId: string, groupId?: string | null, branchId?: string | null) {
  let cleanGroupId = groupId && groupId.trim() ? groupId.trim() : null;
  let cleanBranchId = branchId && branchId.trim() ? branchId.trim() : null;

  if (cleanGroupId) {
    const grp = await prisma.group.findFirst({
      where: { id: cleanGroupId, tenantId, deletedAt: null },
      select: { id: true, branchId: true },
    });
    if (!grp) throw new BadRequestError('Tanlangan guruh topilmadi');
    if (!cleanBranchId) cleanBranchId = grp.branchId;
  }

  if (cleanBranchId) {
    const br = await prisma.branch.findFirst({
      where: { id: cleanBranchId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!br) throw new BadRequestError('Tanlangan filial topilmadi');
  }

  return { groupId: cleanGroupId, branchId: cleanBranchId };
}

export const camerasService = {
  async getStaffCameras(tenantId: string, branchId?: string, includeInactive = false) {
    const [tenant, list] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { features: true } }),
      prisma.camera.findMany({
        where: {
          tenantId,
          deletedAt: null,
          ...(includeInactive ? {} : { isActive: true }),
          ...(branchId ? { OR: [{ branchId }, { branchId: null }] } : {}),
        },
        include: {
          group: { select: { name: true } },
          branch: { select: { name: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    const config = extractCameraConfig(tenant?.features);
    const { isWeekend } = getTashkentWeekendStatus();

    return {
      config,
      isWeekend,
      cameras: list.map(serializeCamera),
    };
  },

  async createCamera(tenantId: string, fallbackBranchId: string | undefined, input: CameraInput) {
    const scoped = await resolveScopeIds(tenantId, input.groupId, input.branchId || fallbackBranchId);

    const created = await prisma.camera.create({
      data: {
        tenantId,
        branchId: scoped.branchId,
        groupId: scoped.groupId,
        name: input.name.trim(),
        location: input.location?.trim() || null,
        streamUrl: input.streamUrl.trim(),
        streamType: input.streamType || 'hls',
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
        sortOrder: input.sortOrder ?? 0,
      },
      include: {
        group: { select: { name: true } },
        branch: { select: { name: true } },
      },
    });

    return serializeCamera(created);
  },

  async updateCamera(tenantId: string, id: string, input: Partial<CameraInput>) {
    const existing = await prisma.camera.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Kamera topilmadi');

    let nextGroupId = existing.groupId;
    let nextBranchId = existing.branchId;
    if (input.groupId !== undefined || input.branchId !== undefined) {
      const scoped = await resolveScopeIds(
        tenantId,
        input.groupId !== undefined ? input.groupId : existing.groupId,
        input.branchId !== undefined ? input.branchId : existing.branchId
      );
      nextGroupId = scoped.groupId;
      nextBranchId = scoped.branchId;
    }

    const updated = await prisma.camera.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.location !== undefined && { location: input.location?.trim() || null }),
        ...(input.streamUrl !== undefined && { streamUrl: input.streamUrl.trim() }),
        ...(input.streamType !== undefined && { streamType: input.streamType }),
        ...(input.isActive !== undefined && { isActive: Boolean(input.isActive) }),
        ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
        groupId: nextGroupId,
        branchId: nextBranchId,
      },
      include: {
        group: { select: { name: true } },
        branch: { select: { name: true } },
      },
    });

    return serializeCamera(updated);
  },

  async deleteCamera(tenantId: string, id: string) {
    const existing = await prisma.camera.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Kamera topilmadi');

    await prisma.camera.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  },
};
