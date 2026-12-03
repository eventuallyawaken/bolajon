import { prisma } from '../../config/db.js';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError.js';
import { hashPassword } from '../../common/utils/password.js';
import { buildPhoneVariants, formatUzPhoneSpaced } from '../../common/utils/phone.js';

function resolveRoleSlug(roleLabel: string): string {
  const lower = roleLabel.trim().toLowerCase();
  if (lower.includes('tarbiyachi') || lower === 'teacher') return 'teacher';
  if (lower.includes('direktor') || lower === 'director') return 'director';
  if (lower.includes('hisobchi') || lower === 'accountant') return 'accountant';
  if (lower.includes('hamshira') || lower === 'nurse') return 'nurse';
  if (lower.includes('oshpaz') || lower === 'chef') return 'chef';
  if (lower.includes('qorovul') || lower.includes('riqchi') || lower === 'guard' || lower === 'security') return 'guard';
  if (lower.includes('ota') || lower === 'parent') return 'parent';
  return lower.replace(/[^a-z0-9]/g, '_');
}

function normalizeUsernameInput(username?: string, login?: string): string | undefined {
  const raw = (username ?? login ?? '').trim().toLowerCase().replace(/^@/, '');
  return raw || undefined;
}

async function syncGroupTeacherAssignment(
  tenantId: string,
  fullName: string,
  roleLabel: string,
  groupName?: string
) {
  if (!groupName || !groupName.trim()) return;
  const group = await prisma.group.findFirst({
    where: { tenantId, deletedAt: null, name: groupName.trim() },
    select: { id: true },
  });
  if (!group) return;

  const isAssistant = roleLabel.toLowerCase().includes('yordamchi');
  await prisma.group.update({
    where: { id: group.id },
    data: isAssistant ? { assistantTeacher: fullName } : { mainTeacherName: fullName },
  });
}

export const staffService = {
  async getStaffList(tenantId: string, branchId?: string, search?: string) {
    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
      role: {
        slug: { notIn: ['parent', 'ota_ona', 'superadmin'] },
      },
    };
    if (branchId) where.branchId = branchId;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        role: true,
        branch: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const groups = await prisma.group.findMany({
      where: { tenantId, deletedAt: null },
      select: { name: true, mainTeacherName: true, assistantTeacher: true },
    });
    const teacherGroupMap = new Map<string, string>();
    for (const g of groups) {
      teacherGroupMap.set(g.mainTeacherName.toLowerCase(), g.name);
      if (g.assistantTeacher) {
        teacherGroupMap.set(g.assistantTeacher.toLowerCase(), g.name);
      }
    }

    return users.map((u) => {
      const assigned = teacherGroupMap.get(u.fullName.toLowerCase());
      return {
        id: u.id,
        fullName: u.fullName,
        role: u.role?.name || 'Xodim',
        roleSlug: u.role?.slug || '',
        phone: u.phone,
        username: u.username || '',
        branchId: u.branchId || undefined,
        branchName: u.branch?.name || undefined,
        groupAssigned: assigned || undefined,
        salary: Number(u.salaryAmount),
        status: (u.status === 'leave' ? 'leave' : 'active') as 'active' | 'leave',
        hiredDate: u.hiredDate ? u.hiredDate.toISOString().slice(0, 10) : u.createdAt.toISOString().slice(0, 10),
      };
    });
  },

  async createStaff(tenantId: string, branchId: string | undefined, input: {
    fullName: string;
    role: string;
    phone: string;
    username?: string;
    login?: string;
    password?: string;
    groupAssigned?: string;
    salary: number;
  }) {
    let targetBranchId = branchId;
    if (!targetBranchId) {
      const firstBranch = await prisma.branch.findFirst({ where: { tenantId, deletedAt: null } });
      if (!firstBranch) throw new NotFoundError('Filial topilmadi');
      targetBranchId = firstBranch.id;
    }

    const formattedPhone = formatUzPhoneSpaced(input.phone);
    const phoneVariants = buildPhoneVariants(input.phone);
    const existingPhoneUser = await prisma.user.findFirst({
      where: { phone: { in: phoneVariants } },
    });
    if (existingPhoneUser) {
      throw new BadRequestError('Ushbu telefon raqami tizimda allaqachon mavjud');
    }

    const normalizedUsername = normalizeUsernameInput(input.username, input.login);
    if (normalizedUsername) {
      const existingUsername = await prisma.user.findFirst({
        where: { username: { equals: normalizedUsername, mode: 'insensitive' } },
      });
      if (existingUsername) {
        throw new BadRequestError('Ushbu login tizimda allaqachon band. Boshqa login kiriting.');
      }
    }

    // Slug for role
    const roleSlug = resolveRoleSlug(input.role);
    let role = await prisma.role.findFirst({
      where: {
        OR: [
          { tenantId: 'system', slug: roleSlug },
          { tenantId, slug: roleSlug },
          { tenantId: null, slug: roleSlug },
        ],
      },
    });

    if (!role) {
      role = await prisma.role.create({
        data: {
          tenantId,
          name: input.role,
          slug: roleSlug,
          description: `${input.role} lavozimi`,
        },
      });
    } else if (role.name !== input.role && role.tenantId === tenantId) {
      role = await prisma.role.update({
        where: { id: role.id },
        data: { name: input.role },
      });
    }

    const passwordHash = await hashPassword(input.password?.trim() || 'Password123!');
    const user = await prisma.user.create({
      data: {
        tenantId,
        branchId: targetBranchId,
        roleId: role.id,
        fullName: input.fullName,
        phone: formattedPhone,
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        passwordHash,
        salaryAmount: BigInt(Math.round(input.salary)),
        status: 'active',
        hiredDate: new Date(),
      },
      include: { role: true, branch: true },
    });

    await syncGroupTeacherAssignment(tenantId, user.fullName, input.role, input.groupAssigned);

    return {
      id: user.id,
      fullName: user.fullName,
      role: input.role || user.role.name,
      roleSlug: user.role.slug,
      phone: user.phone,
      username: user.username || '',
      branchId: user.branchId || undefined,
      branchName: user.branch?.name || undefined,
      groupAssigned: input.groupAssigned || undefined,
      salary: Number(user.salaryAmount),
      status: 'active' as const,
      hiredDate: user.hiredDate!.toISOString().slice(0, 10),
    };
  },

  async updateStaff(tenantId: string, id: string, input: {
    fullName?: string;
    role?: string;
    phone?: string;
    username?: string;
    login?: string;
    password?: string;
    groupAssigned?: string;
    salary?: number;
    status?: 'active' | 'leave' | 'inactive';
    branchId?: string;
  }) {
    const existing = await prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { role: true },
    });
    if (!existing) throw new NotFoundError('Xodim topilmadi');

    let nextPhone: string | undefined;
    if (input.phone && input.phone.trim()) {
      const formatted = formatUzPhoneSpaced(input.phone);
      const variants = buildPhoneVariants(input.phone);
      const duplicate = await prisma.user.findFirst({
        where: { phone: { in: variants }, id: { not: id } },
      });
      if (duplicate) {
        throw new BadRequestError('Ushbu telefon raqami boshqa xodimga biriktirilgan');
      }
      nextPhone = formatted;
    }

    const rawLoginProvided = input.username !== undefined || input.login !== undefined;
    const normalizedUsername = normalizeUsernameInput(input.username, input.login);
    if (normalizedUsername) {
      const dupUser = await prisma.user.findFirst({
        where: { username: { equals: normalizedUsername, mode: 'insensitive' }, id: { not: id } },
      });
      if (dupUser) {
        throw new BadRequestError('Ushbu login boshqa xodim tomonidan band qilingan');
      }
    }

    let roleId = existing.roleId;
    if (input.role && input.role !== existing.role.name) {
      const roleSlug = resolveRoleSlug(input.role);
      let role = await prisma.role.findFirst({
        where: {
          OR: [
            { tenantId: 'system', slug: roleSlug },
            { tenantId, slug: roleSlug },
            { tenantId: null, slug: roleSlug },
          ],
        },
      });
      if (!role) {
        role = await prisma.role.create({
          data: {
            tenantId,
            name: input.role,
            slug: roleSlug,
            description: `${input.role} lavozimi`,
          },
        });
      }
      roleId = role.id;
    }

    const updatedPasswordHash = input.password?.trim()
      ? await hashPassword(input.password.trim())
      : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(input.fullName && { fullName: input.fullName }),
        ...(nextPhone && { phone: nextPhone }),
        ...(rawLoginProvided && { username: normalizedUsername ?? null }),
        ...(updatedPasswordHash && { passwordHash: updatedPasswordHash }),
        ...(input.salary !== undefined && { salaryAmount: BigInt(Math.round(input.salary)) }),
        ...(input.status && { status: input.status }),
        ...(input.branchId && { branchId: input.branchId }),
        roleId,
      },
      include: { role: true, branch: true },
    });

    await syncGroupTeacherAssignment(
      tenantId,
      updated.fullName,
      input.role || updated.role.name,
      input.groupAssigned
    );

    if (updatedPasswordHash || input.status === 'inactive') {
      await prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return {
      id: updated.id,
      fullName: updated.fullName,
      role: input.role || updated.role.name,
      roleSlug: updated.role.slug,
      phone: updated.phone,
      username: updated.username || '',
      branchId: updated.branchId || undefined,
      branchName: updated.branch?.name || undefined,
      groupAssigned: input.groupAssigned || undefined,
      salary: Number(updated.salaryAmount),
      status: (updated.status === 'leave' ? 'leave' : 'active') as 'active' | 'leave',
      hiredDate: updated.hiredDate?.toISOString().slice(0, 10) || updated.createdAt.toISOString().slice(0, 10),
    };
  },

  async deleteStaff(tenantId: string, id: string, requesterUserId?: string) {
    if (requesterUserId && id === requesterUserId) {
      throw new BadRequestError('O‘z hisobingizni o‘chira olmaysiz');
    }
    const existing = await prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Xodim topilmadi');

    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'inactive' },
    });
    await prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { id, success: true };
  },
};
