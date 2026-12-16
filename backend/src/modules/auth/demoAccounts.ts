import { prisma } from '../../config/db.js';
import { hashPassword } from '../../common/utils/password.js';

export const DEMO_DEFAULT_PASSWORD = 'Password123!';
export const DEMO_TENANT_ID = 'tenant-demo';

export interface DemoAccountSpec {
  id: string;
  roleSlug: 'director' | 'accountant' | 'teacher' | 'nurse' | 'chef' | 'guard' | 'parent';
  fullName: string;
  phone: string;
  username: string;
  email: string;
  salaryAmount: bigint;
}

export const DEMO_ACCOUNTS: DemoAccountSpec[] = [
  {
    id: 'usr-director',
    roleSlug: 'director',
    fullName: 'Dilnoza Murodova',
    phone: '+998 90 123 45 66',
    username: 'direktor',
    email: 'director@bolajon-ziyo.uz',
    salaryAmount: BigInt(8500000),
  },
  {
    id: 'usr-accountant',
    roleSlug: 'accountant',
    fullName: 'Nodira Aliyeva',
    phone: '+998 93 456 33 44',
    username: 'hisobchi',
    email: 'accountant@bolajon-ziyo.uz',
    salaryAmount: BigInt(6000000),
  },
  {
    id: 'usr-teacher',
    roleSlug: 'teacher',
    fullName: 'Zilola Rahimova',
    phone: '+998 90 234 11 22',
    username: 'tarbiyachi',
    email: 'teacher@bolajon-ziyo.uz',
    salaryAmount: BigInt(4500000),
  },
  {
    id: 'usr-nurse',
    roleSlug: 'nurse',
    fullName: 'Feruza Karimova',
    phone: '+998 97 567 44 55',
    username: 'hamshira',
    email: 'nurse@bolajon-ziyo.uz',
    salaryAmount: BigInt(3800000),
  },
  {
    id: 'usr-chef',
    roleSlug: 'chef',
    fullName: 'Rustam Qodirov',
    phone: '+998 94 555 22 11',
    username: 'oshpaz',
    email: 'chef@bolajon-ziyo.uz',
    salaryAmount: BigInt(4200000),
  },
  {
    id: 'usr-guard',
    roleSlug: 'guard',
    fullName: 'Sherzod Alimov',
    phone: '+998 95 666 33 22',
    username: 'qorovul',
    email: 'guard@bolajon-ziyo.uz',
    salaryAmount: BigInt(3200000),
  },
  {
    id: 'usr-parent-demo',
    roleSlug: 'parent',
    fullName: 'Shavkat Rahimov',
    phone: '+998 90 777 88 99',
    username: 'otaona',
    email: 'parent@bolajon-ziyo.uz',
    salaryAmount: BigInt(0),
  },
];

export function findDemoSpecById(userId?: string | null): DemoAccountSpec | undefined {
  if (!userId) return undefined;
  return DEMO_ACCOUNTS.find((a) => a.id === userId);
}

export function findDemoSpecByRole(role?: string | null): DemoAccountSpec | undefined {
  if (!role) return undefined;
  const normalized = role.toLowerCase().trim();
  return DEMO_ACCOUNTS.find((a) => a.roleSlug === normalized);
}

/**
 * Restores a modified demo account back to its canonical credentials & active state.
 */
export async function restoreDemoUser(userId?: string | null): Promise<boolean> {
  const spec = findDemoSpecById(userId);
  if (!spec) return false;

  const existing = await prisma.user.findUnique({ where: { id: spec.id } });
  if (!existing) return false;

  const passwordHash = await hashPassword(DEMO_DEFAULT_PASSWORD);

  // Release conflicting phone/username if someone reassigned them in sandbox testing
  await prisma.user.updateMany({
    where: {
      id: { not: spec.id },
      OR: [{ phone: spec.phone }, { username: spec.username }],
    },
    data: {
      phone: `${spec.phone}_conflict_${Date.now()}`,
      username: null,
    },
  });

  await prisma.user.update({
    where: { id: spec.id },
    data: {
      fullName: spec.fullName,
      phone: spec.phone,
      username: spec.username,
      email: spec.email,
      passwordHash,
      status: 'active',
      deletedAt: null,
    },
  });

  if (spec.roleSlug === 'director') {
    await prisma.tenant.updateMany({
      where: { id: DEMO_TENANT_ID },
      data: {
        directorName: spec.fullName,
        status: 'active',
        deletedAt: null,
      },
    });
  }

  return true;
}

export async function restoreAllDemoUsers(): Promise<void> {
  for (const spec of DEMO_ACCOUNTS) {
    try {
      await restoreDemoUser(spec.id);
    } catch (err) {
      console.error(`[DemoRestore] ${spec.id} xatolik:`, err);
    }
  }
}
