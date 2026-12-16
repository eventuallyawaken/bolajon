import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function ensureUser(params: {
  id: string;
  tenantId: string | null;
  branchId: string | null;
  roleId: string;
  fullName: string;
  phone: string;
  username?: string;
  email?: string;
  passwordHash: string;
  salaryAmount?: bigint;
}) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ id: params.id }, { phone: params.phone }] },
  });
  if (existing) {
    if (params.username && !existing.username) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { username: params.username, email: existing.email || params.email },
      });
    }
    return existing;
  }

  return prisma.user.create({
    data: {
      id: params.id,
      tenantId: params.tenantId,
      branchId: params.branchId,
      roleId: params.roleId,
      fullName: params.fullName,
      phone: params.phone,
      username: params.username,
      email: params.email,
      passwordHash: params.passwordHash,
      salaryAmount: params.salaryAmount ?? BigInt(0),
      status: 'active',
    },
  });
}

async function main() {
  console.log('Seeding Bolajon ERP database...');

  // 1. SaaS Plans
  await prisma.plan.upsert({
    where: { id: 'plan-start' },
    update: {},
    create: {
      id: 'plan-start',
      name: 'Start tarifi',
      price: BigInt(1200000),
      period: 'oyiga',
      maxBranches: 1,
      maxChildren: 80,
      features: ['1 ta filial', '80 tagacha bola', 'Kunlik davomat va oylik to‘lovlar', 'SMS bildirishnomalar'],
      isPopular: false,
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { id: 'plan-pro' },
    update: {},
    create: {
      id: 'plan-pro',
      name: 'Pro tarifi',
      price: BigInt(2500000),
      period: 'oyiga',
      maxBranches: 3,
      maxChildren: 250,
      features: ['3 tagacha filial', '250 tagacha bola', 'To‘liq moliya + Ombor va Oshxona', 'Ertalabki tibbiy filtr va hamshira'],
      isPopular: true,
    },
  });

  await prisma.plan.upsert({
    where: { id: 'plan-enterprise' },
    update: {},
    create: {
      id: 'plan-enterprise',
      name: 'Enterprise / Network',
      price: BigInt(4500000),
      period: 'oyiga',
      maxBranches: 10,
      maxChildren: 1000,
      features: ['Cheksiz filiallar', 'Cheksiz bolalar va xodimlar bazasi', 'Konsolidatsiyalangan tarmoq moliyasi'],
      isPopular: false,
    },
  });

  // 2. Roles
  const roleDefs = [
    { id: 'role-superadmin', slug: 'superadmin', name: 'Superadmin', description: 'SaaS Platforma egasi va boshqaruvchisi' },
    { id: 'role-director', slug: 'director', name: 'Direktor', description: 'Bog‘cha bosh rahbari (To‘liq huquqlar)' },
    { id: 'role-teacher', slug: 'teacher', name: 'Tarbiyachi', description: 'Guruh va davomat mas’uli' },
    { id: 'role-accountant', slug: 'accountant', name: 'Hisobchi', description: 'Moliya, to‘lovlar, xarajatlar va ombor' },
    { id: 'role-nurse', slug: 'nurse', name: 'Hamshira', description: 'Ertalabki tibbiy filtr va bolalar salomatligi' },
    { id: 'role-chef', slug: 'chef', name: 'Bosh oshpaz', description: 'Kunlik menyu va oshxona ombori nazorati' },
    { id: 'role-guard', slug: 'guard', name: 'Qo‘riqchi', description: 'Darvoza va bolani olib ketish nazorati' },
    { id: 'role-parent', slug: 'parent', name: 'Ota-ona', description: 'Ota-ona mobil ilova foydalanuvchisi' },
  ];

  const rolesMap: Record<string, { id: string }> = {};
  for (const r of roleDefs) {
    rolesMap[r.slug] = await prisma.role.upsert({
      where: { tenantId_slug: { tenantId: 'system', slug: r.slug } },
      update: {},
      create: {
        id: r.id,
        tenantId: 'system',
        name: r.name,
        slug: r.slug,
        description: r.description,
      },
    });
  }

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 3. Superadmin User
  await ensureUser({
    id: 'usr-superadmin',
    tenantId: null,
    branchId: null,
    roleId: rolesMap.superadmin.id,
    fullName: 'Bobur Alimov (Superadmin)',
    phone: '+998 90 000 00 01',
    email: 'superadmin@bolajon.uz',
    passwordHash,
  });

  // 4. Test Kindergarten Tenant
  const demoTenant = await prisma.tenant.upsert({
    where: { slug: 'bolajon-ziyo' },
    update: {},
    create: {
      id: 'tenant-demo',
      name: 'Bolajon Ziyo MChJ (Xususiy MTT)',
      slug: 'bolajon-ziyo',
      directorName: 'Dilnoza Murodova',
      phone: '+998 71 200 11 22',
      email: 'info@bolajon-ziyo.uz',
      planId: proPlan.id,
      status: 'active',
      features: { nurseModule: true, warehouse: true, smsNotice: true },
    },
  });

  // 5. Branch (ensure single active default branch on demoTenant without showing custom switcher)
  let branchChilonzor = await prisma.branch.findFirst({
    where: { tenantId: demoTenant.id, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  });
  if (!branchChilonzor) {
    branchChilonzor = await prisma.branch.upsert({
      where: { id: 'branch-chilonzor' },
      update: { deletedAt: null, status: 'active', name: 'Chilonzor filiali' },
      create: {
        id: 'branch-chilonzor',
        tenantId: demoTenant.id,
        name: 'Chilonzor filiali',
        address: 'Toshkent sh., Chilonzor tumani, 9-mavze, 24-uy',
        managerName: 'Dilnoza Murodova',
        phone: '+998 71 200 11 22',
        capacity: 150,
        groupsCount: 2,
        status: 'active',
      },
    });
  }
  const activeBranchCount = await prisma.branch.count({
    where: { tenantId: demoTenant.id, deletedAt: null },
  });
  if (activeBranchCount <= 1) {
    const prevFeat = (demoTenant.features as Record<string, any>) || {};
    await prisma.tenant.update({
      where: { id: demoTenant.id },
      data: { features: { ...prevFeat, hasCustomBranches: false } },
    });
  }

  // 6. Staff & Parent Users
  await ensureUser({
    id: 'usr-director',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.director.id,
    fullName: 'Dilnoza Murodova',
    phone: '+998 90 123 45 66',
    username: 'direktor',
    email: 'director@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(8500000),
  });

  await ensureUser({
    id: 'usr-teacher',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.teacher.id,
    fullName: 'Zilola Rahimova',
    phone: '+998 90 234 11 22',
    username: 'tarbiyachi',
    email: 'teacher@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(4500000),
  });

  await ensureUser({
    id: 'usr-accountant',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.accountant.id,
    fullName: 'Nodira Aliyeva',
    phone: '+998 93 456 33 44',
    username: 'hisobchi',
    email: 'accountant@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(6000000),
  });

  await ensureUser({
    id: 'usr-nurse',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.nurse.id,
    fullName: 'Feruza Karimova',
    phone: '+998 97 567 44 55',
    username: 'hamshira',
    email: 'nurse@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(3800000),
  });

  await ensureUser({
    id: 'usr-chef',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.chef.id,
    fullName: 'Rustam Qodirov',
    phone: '+998 94 555 22 11',
    username: 'oshpaz',
    email: 'chef@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(4200000),
  });

  await ensureUser({
    id: 'usr-guard',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.guard.id,
    fullName: 'Sherzod Alimov',
    phone: '+998 95 666 33 22',
    username: 'qorovul',
    email: 'guard@bolajon-ziyo.uz',
    passwordHash,
    salaryAmount: BigInt(3200000),
  });

  await ensureUser({
    id: 'usr-parent-demo',
    tenantId: demoTenant.id,
    branchId: branchChilonzor.id,
    roleId: rolesMap.parent.id,
    fullName: 'Shavkat Rahimov',
    phone: '+998 90 777 88 99',
    username: 'otaona',
    email: 'parent@bolajon-ziyo.uz',
    passwordHash,
  });

  // 7. Seed initial Group, Children, Parent, Attendance, Payment, Menu ONLY if DB has no children yet
  const existingChildrenCount = await prisma.child.count({ where: { tenantId: demoTenant.id } });
  if (existingChildrenCount === 0) {
    const group1 = await prisma.group.create({
      data: {
        id: 'grp-kichkintoylar',
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        name: 'Kichkintoylar guruhi',
        ageRange: '2–3 yosh',
        roomNumber: '101',
        mainTeacherName: 'Zilola Rahimova',
        assistantTeacher: 'Muhabbat Alimova',
        capacity: 25,
        colorTag: '#0d9488',
      },
    });

    const parent1 = await prisma.parent.create({
      data: {
        id: 'par-shavkat',
        tenantId: demoTenant.id,
        fullName: 'Shavkat Rahimov',
        phone: '+998 90 777 88 99',
        workplace: 'IT Park Tashkent',
      },
    });

    const child1 = await prisma.child.create({
      data: {
        id: 'ch-temur',
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        groupId: group1.id,
        fullName: 'Aliyev Temur',
        birthDate: new Date('2023-04-12'),
        gender: 'male',
        monthlyFee: BigInt(2800000),
        allergies: 'Yong‘oq, Asal',
        medicalNotes: 'Qon guruhi: II (A) Rh+. Yong‘oq va asalga allergiyasi bor.',
      },
    });

    const child2 = await prisma.child.create({
      data: {
        id: 'ch-madina',
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        groupId: group1.id,
        fullName: 'Aliyeva Madina',
        birthDate: new Date('2022-08-25'),
        gender: 'female',
        monthlyFee: BigInt(2800000),
        allergies: 'Sut mahsulotlari',
        medicalNotes: 'Qon guruhi: I (0) Rh+. Laktozasiz sut berilsin.',
      },
    });

    await prisma.childParent.createMany({
      data: [
        { childId: child1.id, parentId: parent1.id, relationType: 'Otasi', isPrimaryContact: true },
        { childId: child2.id, parentId: parent1.id, relationType: 'Otasi', isPrimaryContact: true },
      ],
    });

    await prisma.medicalRecord.createMany({
      data: [
        { tenantId: demoTenant.id, childId: child1.id, recordType: 'vaccination', description: 'BCG (Silga qarshi)', recordedByRole: 'Hamshira' },
        { tenantId: demoTenant.id, childId: child1.id, recordType: 'vaccination', description: 'DTP (Bo‘g‘ma, qoqshol)', recordedByRole: 'Hamshira' },
        { tenantId: demoTenant.id, childId: child2.id, recordType: 'vaccination', description: 'Qizamiqqa qarshi (KPK)', recordedByRole: 'Hamshira' },
      ],
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    await prisma.attendance.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          groupId: group1.id,
          childId: child1.id,
          date: todayStr,
          isPresent: true,
          status: 'present',
          temperature: 36.6,
          healthStatus: 'healthy',
          notes: 'Kayfiyati a’lo, rasm chizish darsida faol qatnashdi',
          checkedBy: 'Zilola Rahimova',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          groupId: group1.id,
          childId: child2.id,
          date: todayStr,
          isPresent: true,
          status: 'present',
          temperature: 36.5,
          healthStatus: 'healthy',
          notes: 'Umumiy holati yaxshi',
          checkedBy: 'Feruza Karimova (Hamshira)',
        },
      ],
    });

    await prisma.payment.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          childId: child1.id,
          transactionId: 'TRX-202611-001',
          amount: BigInt(2800000),
          month: 'Noyabr 2026',
          method: 'click',
          status: 'paid',
          receiptNumber: 'CHK-2026-11-8902',
          paidAt: new Date(),
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          childId: child2.id,
          transactionId: 'TRX-202611-002',
          amount: BigInt(2800000),
          month: 'Noyabr 2026',
          method: 'payme',
          status: 'paid',
          receiptNumber: 'CHK-2026-11-9005',
          paidAt: new Date(),
        },
      ],
    });
  }

  // 8. Daily Menu if empty
  const existingMenus = await prisma.dailyMenu.count({ where: { tenantId: demoTenant.id } });
  if (existingMenus === 0) {
    await prisma.dailyMenu.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          mealType: 'Nonushta',
          dishName: 'Suli bo‘tqasi sariyog‘ bilan',
          description: 'Pishloqli buterbrod, shirin choy (Tarkibida: Sut)',
          calories: '320 kkal',
          time: '08:30 - 09:00',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          mealType: 'Ikkinchi nonushta',
          dishName: 'Olma sharbati va pechenye',
          description: 'Yangi siqilgan tabiiy olma sharbati',
          calories: '120 kkal',
          time: '10:30',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          mealType: 'Tushlik',
          dishName: 'Frikadelkali sho‘rva va grechka',
          description: 'Mol go‘shtli podliv, yangi karam salati, non',
          calories: '540 kkal',
          time: '12:30 - 13:15',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          mealType: 'Tolma choy',
          dishName: 'Tvorogli quymoq (sirnik)',
          description: 'Yalpizli choy (Tarkibida: Sut, Tuxum)',
          calories: '210 kkal',
          time: '15:45',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          mealType: 'Kechki ovqat',
          dishName: 'Sabzavotli ragu tovuq go‘shti bilan',
          description: 'Quritilgan meva kompoti',
          calories: '380 kkal',
          time: '17:30 - 18:00',
        },
      ],
    });
  }

  // 9. Default Live Demo Cameras (visible to director & all groups/parents)
  const existingCameras = await prisma.camera.count({
    where: { tenantId: demoTenant.id, deletedAt: null },
  });
  if (existingCameras === 0) {
    await prisma.camera.createMany({
      data: [
        {
          id: 'cam-demo-1',
          tenantId: demoTenant.id,
          branchId: null,
          groupId: null,
          name: '1-kamera • Hovli va ko‘cha kuzatuvi',
          location: 'Umumiy hudud • Jonli HD oqim (Norvegiya)',
          streamUrl: 'https://kamera.vegvesen.no/public/1029002_1/manifest.m3u8',
          streamType: 'hls',
          isActive: true,
          sortOrder: 1,
        },
        {
          id: 'cam-demo-2',
          tenantId: demoTenant.id,
          branchId: null,
          groupId: null,
          name: '2-kamera • Kirish va maydoncha kuzatuvi',
          location: 'Umumiy hudud • Jonli HD 720p oqim',
          streamUrl: 'https://cctvjss.jogjakota.go.id/dprd-kota/depan-dprd-v-selatan.stream/playlist.m3u8',
          streamType: 'hls',
          isActive: true,
          sortOrder: 2,
        },
      ],
    });
  }

  // 10. Clean 2 Groups + 10 Children (all linked to real parents & unified branch)
  const grpKichkintoylar = await prisma.group.upsert({
    where: { id: 'grp-kichkintoylar' },
    update: {
      branchId: branchChilonzor.id,
      deletedAt: null,
      name: 'Kichkintoylar guruhi',
      ageRange: '2–3 yosh',
      roomNumber: '101',
      mainTeacherName: 'Zilola Rahimova',
      capacity: 20,
    },
    create: {
      id: 'grp-kichkintoylar',
      tenantId: demoTenant.id,
      branchId: branchChilonzor.id,
      name: 'Kichkintoylar guruhi',
      ageRange: '2–3 yosh',
      roomNumber: '101',
      mainTeacherName: 'Zilola Rahimova',
      assistantTeacher: 'Muhabbat Alimova',
      capacity: 20,
      colorTag: '#0d9488',
    },
  });

  const grpYulduz = await prisma.group.upsert({
    where: { id: 'grp-yulduzcha' },
    update: {
      branchId: branchChilonzor.id,
      deletedAt: null,
      name: 'Yulduzcha guruhi',
      ageRange: '4–5 yosh',
      roomNumber: '102',
      mainTeacherName: 'Madina Karimova',
      capacity: 25,
    },
    create: {
      id: 'grp-yulduzcha',
      tenantId: demoTenant.id,
      branchId: branchChilonzor.id,
      name: 'Yulduzcha guruhi',
      ageRange: '4–5 yosh',
      roomNumber: '102',
      mainTeacherName: 'Madina Karimova',
      assistantTeacher: 'Dilafruz Sobirova',
      capacity: 25,
      colorTag: '#0284c7',
    },
  });

  // Remove 3rd demo group so demo kindergarten stays cleanly at 2 groups
  await prisma.group.updateMany({
    where: { id: 'grp-quyoshcha', tenantId: demoTenant.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });

  const demoRoster = [
    // Group 1: Kichkintoylar guruhi (5 children)
    {
      id: 'ch-temur',
      groupId: grpKichkintoylar.id,
      fullName: 'Aliyev Temur',
      birthDate: new Date('2023-04-12'),
      gender: 'male',
      monthlyFee: BigInt(2800000),
      allergies: 'Yong‘oq, Asal',
      dislikedFoods: 'Sutli sho‘rva',
      foodNote: 'Iliq choy ichadi',
      medicalNotes: 'Qon guruhi: II (A) Rh+. Yong‘oq va asalga allergiyasi bor.',
      parentId: 'par-shavkat',
      parentName: 'Shavkat Rahimov',
      parentPhone: '+998 90 777 88 99',
      parentRelation: 'Otasi',
      temp: 36.6,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: 'Kayfiyati a’lo, rasm chizish darsida faol qatnashdi',
    },
    {
      id: 'ch-madina',
      groupId: grpKichkintoylar.id,
      fullName: 'Aliyeva Madina',
      birthDate: new Date('2022-08-25'),
      gender: 'female',
      monthlyFee: BigInt(2800000),
      allergies: 'Sut mahsulotlari',
      dislikedFoods: 'Piyoz',
      foodNote: 'Laktozasiz sut berilsin',
      medicalNotes: 'Qon guruhi: I (0) Rh+. Laktozasiz sut berilsin.',
      parentId: 'par-shavkat',
      parentName: 'Shavkat Rahimov',
      parentPhone: '+998 90 777 88 99',
      parentRelation: 'Otasi',
      temp: 36.5,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: 'Umumiy holati yaxshi',
    },
    {
      id: 'ch-soliha',
      groupId: grpKichkintoylar.id,
      fullName: 'Tursunova Soliha',
      birthDate: new Date('2023-02-05'),
      gender: 'female',
      monthlyFee: BigInt(2200000),
      allergies: '',
      dislikedFoods: 'Baliq',
      foodNote: 'Porsiyasi yarim',
      medicalNotes: 'Sog‘lom',
      parentId: 'par-azizbek',
      parentName: 'Azizbek Tursunov',
      parentPhone: '+998 90 312 45 67',
      parentRelation: 'Otasi',
      temp: 36.6,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: 'Faol va quvnoq',
    },
    {
      id: 'ch-sardor',
      groupId: grpKichkintoylar.id,
      fullName: 'Saidov Sardorbek',
      birthDate: new Date('2023-01-19'),
      gender: 'male',
      monthlyFee: BigInt(2400000),
      allergies: '',
      dislikedFoods: '',
      foodNote: 'Meva pyuresini yaxshi ko‘radi',
      medicalNotes: 'Sog‘lom',
      parentId: 'par-malika',
      parentName: 'Malika Saidova',
      parentPhone: '+998 93 210 88 12',
      parentRelation: 'Onasi',
      temp: 36.7,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: '',
    },
    {
      id: 'ch-ezoza',
      groupId: grpKichkintoylar.id,
      fullName: 'Olimova Ezoza',
      birthDate: new Date('2022-12-03'),
      gender: 'female',
      monthlyFee: BigInt(2300000),
      allergies: 'Shokolad',
      dislikedFoods: 'Karam',
      foodNote: '',
      medicalNotes: 'Shirinlik cheklansin',
      parentId: 'par-javohir',
      parentName: 'Javohir Olimov',
      parentPhone: '+998 99 441 55 20',
      parentRelation: 'Otasi',
      temp: 36.6,
      healthStatus: 'healthy',
      attStatus: 'excused',
      attPresent: false,
      attNotes: 'Oilaviy sabab bilan bugun kelmadi',
    },
    // Group 2: Yulduzcha guruhi (5 children)
    {
      id: 'ch-amirbek',
      groupId: grpYulduz.id,
      fullName: 'Karimov Amirbek',
      birthDate: new Date('2021-11-18'),
      gender: 'male',
      monthlyFee: BigInt(2500000),
      allergies: 'Sitrus mevalar',
      dislikedFoods: 'Sutli bo‘tqa',
      foodNote: 'Iliq suv ichadi',
      medicalNotes: 'Qon guruhi: III (B) Rh+',
      parentId: 'par-dilbar',
      parentName: 'Dilbar Karimova',
      parentPhone: '+998 91 333 44 55',
      parentRelation: 'Onasi',
      temp: 37.4,
      healthStatus: 'flu',
      attStatus: 'late',
      attPresent: true,
      attNotes: 'Ertalabki tibbiy filtrda biroz harorat aniqlandi (kuzatuvda)',
    },
    {
      id: 'ch-bilol',
      groupId: grpYulduz.id,
      fullName: 'Islomov Bilolbek',
      birthDate: new Date('2022-01-22'),
      gender: 'male',
      monthlyFee: BigInt(2500000),
      allergies: 'Tuxum oqi',
      dislikedFoods: '',
      foodNote: '',
      medicalNotes: 'Tuxumli taomlar berilmasin',
      parentId: 'par-nodira-isl',
      parentName: 'Nodira Islomova',
      parentPhone: '+998 90 544 19 28',
      parentRelation: 'Onasi',
      temp: 36.6,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: '',
    },
    {
      id: 'ch-yasmina',
      groupId: grpYulduz.id,
      fullName: 'Raxmatova Yasmina',
      birthDate: new Date('2021-06-14'),
      gender: 'female',
      monthlyFee: BigInt(2600000),
      allergies: '',
      dislikedFoods: 'Qovoq',
      foodNote: 'Logoped mashg‘ulotiga qatnashadi',
      medicalNotes: 'Sog‘lom',
      parentId: 'par-kamola',
      parentName: 'Kamola Raxmatova',
      parentPhone: '+998 94 612 73 40',
      parentRelation: 'Onasi',
      temp: 36.5,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: 'She’r yodlash mashg‘ulotida faol',
    },
    {
      id: 'ch-muslima',
      groupId: grpYulduz.id,
      fullName: 'Qodirova Muslima',
      birthDate: new Date('2021-09-09'),
      gender: 'female',
      monthlyFee: BigInt(2500000),
      allergies: '',
      dislikedFoods: '',
      foodNote: '',
      medicalNotes: 'Sog‘lom',
      parentId: 'par-anvar',
      parentName: 'Anvar Qodirov',
      parentPhone: '+998 97 715 30 60',
      parentRelation: 'Otasi',
      temp: 36.6,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: '',
    },
    {
      id: 'ch-muhammadali',
      groupId: grpYulduz.id,
      fullName: 'Xasanov Muhammadali',
      birthDate: new Date('2021-04-28'),
      gender: 'male',
      monthlyFee: BigInt(2600000),
      allergies: 'Qulupnay',
      dislikedFoods: 'Tvorog',
      foodNote: 'Nonushtaga bo‘tqa yeydi',
      medicalNotes: 'Sog‘lom',
      parentId: 'par-umid',
      parentName: 'Umid Xasanov',
      parentPhone: '+998 95 822 14 90',
      parentRelation: 'Otasi',
      temp: 36.7,
      healthStatus: 'healthy',
      attStatus: 'present',
      attPresent: true,
      attNotes: '',
    },
  ];

  const todayStr = new Date().toISOString().slice(0, 10);
  for (const item of demoRoster) {
    await prisma.parent.upsert({
      where: { id: item.parentId },
      update: { fullName: item.parentName, phone: item.parentPhone },
      create: {
        id: item.parentId,
        tenantId: demoTenant.id,
        fullName: item.parentName,
        phone: item.parentPhone,
      },
    });

    await prisma.child.upsert({
      where: { id: item.id },
      update: {
        branchId: branchChilonzor.id,
        groupId: item.groupId,
        deletedAt: null,
        status: 'active',
      },
      create: {
        id: item.id,
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        groupId: item.groupId,
        fullName: item.fullName,
        birthDate: item.birthDate,
        gender: item.gender,
        monthlyFee: item.monthlyFee,
        allergies: item.allergies,
        dislikedFoods: item.dislikedFoods,
        foodNote: item.foodNote,
        medicalNotes: item.medicalNotes,
        status: 'active',
      },
    });

    await prisma.childParent.upsert({
      where: { childId_parentId: { childId: item.id, parentId: item.parentId } },
      update: { relationType: item.parentRelation, isPrimaryContact: true },
      create: {
        childId: item.id,
        parentId: item.parentId,
        relationType: item.parentRelation,
        isPrimaryContact: true,
      },
    });

    const existingAtt = await prisma.attendance.findUnique({
      where: { childId_date: { childId: item.id, date: todayStr } },
    });
    if (!existingAtt) {
      await prisma.attendance.create({
        data: {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          groupId: item.groupId,
          childId: item.id,
          date: todayStr,
          isPresent: item.attPresent,
          status: item.attStatus,
          temperature: item.temp,
          healthStatus: item.healthStatus,
          notes: item.attNotes,
          checkedBy: item.temp >= 37.2 ? 'Feruza Karimova (Hamshira)' : 'Zilola Rahimova',
        },
      });
    } else {
      await prisma.attendance.update({
        where: { id: existingAtt.id },
        data: { branchId: branchChilonzor.id, groupId: item.groupId },
      });
    }
  }

  // Keep all tenant-demo operational tables unified on the active default branch
  await prisma.$transaction([
    prisma.user.updateMany({ where: { tenantId: demoTenant.id, deletedAt: null }, data: { branchId: branchChilonzor.id } }),
    prisma.payment.updateMany({ where: { tenantId: demoTenant.id }, data: { branchId: branchChilonzor.id } }),
    prisma.expense.updateMany({ where: { tenantId: demoTenant.id }, data: { branchId: branchChilonzor.id } }),
    prisma.warehouseItem.updateMany({ where: { tenantId: demoTenant.id }, data: { branchId: branchChilonzor.id } }),
    prisma.dailyMenu.updateMany({ where: { tenantId: demoTenant.id }, data: { branchId: branchChilonzor.id } }),
  ]);

  const cardsCount = await prisma.paymentCard.count({
    where: { tenantId: demoTenant.id, deletedAt: null },
  });
  let demoCardId: string | null = null;
  if (cardsCount === 0) {
    const c1 = await prisma.paymentCard.create({
      data: {
        id: 'card-demo-uzcard',
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        cardType: 'uzcard',
        bankName: 'Kapitalbank Uzcard',
        cardNumber: '8600 1204 8810 4418',
        cardHolder: 'DILNOZA MURODOVA',
        note: 'To‘lov chekini ilovadan yuboring',
        isActive: true,
        sortOrder: 1,
      },
    });
    demoCardId = c1.id;
    await prisma.paymentCard.create({
      data: {
        id: 'card-demo-humo',
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        cardType: 'humo',
        bankName: 'Ipak Yo‘li Humo',
        cardNumber: '9860 3501 2290 7721',
        cardHolder: 'BOLAJON ZIYO MCHJ',
        note: 'Zaxira karta',
        isActive: true,
        sortOrder: 2,
      },
    });
  }

  const existingPending = await prisma.payment.count({
    where: { tenantId: demoTenant.id, status: 'pending' },
  });
  const anyChild = await prisma.child.findFirst({ where: { tenantId: demoTenant.id, deletedAt: null } });
  if (existingPending === 0 && anyChild) {
    await prisma.payment.upsert({
      where: { transactionId: 'TRX-DEMO-PENDING-01' },
      update: {},
      create: {
        tenantId: demoTenant.id,
        branchId: branchChilonzor.id,
        childId: anyChild.id,
        paymentCardId: demoCardId,
        transactionId: 'TRX-DEMO-PENDING-01',
        amount: BigInt(1800000),
        baseAmount: BigInt(1800000),
        month: 'Dekabr 2026',
        billingMonth: new Date().toISOString().slice(0, 7),
        method: 'card_transfer',
        status: 'pending',
        receiptNumber: 'CHK-DEMO-1042',
        paidAt: new Date(),
      },
    });
  }

  const expCount = await prisma.expense.count({ where: { tenantId: demoTenant.id } });
  if (expCount === 0) {
    const todayStr = new Date().toISOString().slice(0, 10);
    await prisma.expense.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          title: 'Oshxona uchun sabzavot va meva xaridi',
          category: 'Oziq-ovqat',
          amount: BigInt(2450000),
          recipient: 'Chorsu Agro MChJ',
          paymentMethod: 'Karta / Bank',
          date: todayStr,
          notes: 'Haftalik yangi mahsulotlar',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          title: 'Elektr energiyasi va tabiiy gaz to‘lovi',
          category: 'Kommunal',
          amount: BigInt(1320000),
          recipient: 'Hududiy Elektr Tarmoqlari',
          paymentMethod: 'Hisob raqam',
          date: todayStr,
          notes: 'Dekabr oyi avans to‘lovi',
        },
        {
          tenantId: demoTenant.id,
          branchId: branchChilonzor.id,
          title: 'Rivojlantiruvchi o‘yinchoqlar va albomlar',
          category: 'O‘quv jihozlari',
          amount: BigInt(890000),
          recipient: 'Bilimdon Savdo',
          paymentMethod: 'Naqd kassa',
          date: todayStr,
        },
      ],
    });
  }

  const whCount = await prisma.warehouseItem.count({ where: { tenantId: demoTenant.id } });
  if (whCount === 0) {
    const nowIso = new Date().toISOString().slice(0, 10);
    await prisma.warehouseItem.createMany({
      data: [
        { tenantId: demoTenant.id, branchId: branchChilonzor.id, name: 'Kartoshka', category: 'Sabzavotlar', quantity: 42, unit: 'kg', minThreshold: 15, lastActionAt: nowIso, status: 'enough' },
        { tenantId: demoTenant.id, branchId: branchChilonzor.id, name: 'Lazer guruch', category: 'Don mahsulotlari', quantity: 26, unit: 'kg', minThreshold: 10, lastActionAt: nowIso, status: 'enough' },
        { tenantId: demoTenant.id, branchId: branchChilonzor.id, name: 'Mol go‘shti', category: 'Go‘sht', quantity: 14, unit: 'kg', minThreshold: 8, lastActionAt: nowIso, status: 'enough' },
        { tenantId: demoTenant.id, branchId: branchChilonzor.id, name: 'Tabiiy sut', category: 'Sut mahsulotlari', quantity: 4, unit: 'litr', minThreshold: 12, lastActionAt: nowIso, status: 'low' },
        { tenantId: demoTenant.id, branchId: branchChilonzor.id, name: 'Sariyog‘', category: 'Sut mahsulotlari', quantity: 2, unit: 'kg', minThreshold: 5, lastActionAt: nowIso, status: 'low' },
      ],
    });
  }

  const pickupCount = await prisma.pickupAuthorization.count({ where: { tenantId: demoTenant.id } });
  const pickupChild = await prisma.child.findFirst({ where: { id: 'ch-temur' } }) || anyChild;
  if (pickupCount === 0 && pickupChild) {
    const todayStr = new Date().toISOString().slice(0, 10);
    await prisma.pickupAuthorization.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          childId: pickupChild.id,
          personName: 'Rahimov Alisher (Bobosi)',
          relation: 'Bobosi',
          phone: '+998 90 311 22 33',
          passportInfo: 'AB 4419201',
          pickupDate: todayStr,
          expectedTime: '17:30',
          notes: 'Doimiy ishonchli shaxs',
          status: 'active',
        },
        {
          tenantId: demoTenant.id,
          childId: pickupChild.id,
          personName: 'Rahimova Nodira (Onasi)',
          relation: 'Onasi',
          phone: '+998 90 777 44 55',
          passportInfo: 'AD 8820194',
          pickupDate: todayStr,
          expectedTime: '18:00',
          status: 'active',
        },
      ],
    });
  }

  const notifCount = await prisma.notification.count({ where: { tenantId: demoTenant.id } });
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          tenantId: demoTenant.id,
          targetRole: 'hisobchi',
          category: 'payment',
          title: 'Yangi to‘lov cheki yuborildi',
          message: 'Ota-ona tomonidan 1 800 000 so‘mlik chek tasdiqlash uchun yuborildi.',
          type: 'warning',
          link: '/payments',
        },
        {
          tenantId: demoTenant.id,
          targetRole: 'hamshira',
          category: 'medical',
          title: 'Tibbiy filtr eslatmasi',
          message: 'Karimov Amirbekda biroz harorat (37.4°C) qayd etildi.',
          type: 'danger',
          link: '/medical',
        },
        {
          tenantId: demoTenant.id,
          targetRole: 'oshpaz',
          category: 'system',
          title: 'Ombor zaxirasi kamaydi',
          message: 'Tabiiy sut va sariyog‘ zaxirasi minimal me’yordan past.',
          type: 'warning',
          link: '/warehouse',
        },
      ],
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
