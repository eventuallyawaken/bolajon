import type {
  ParentChild,
  ParentChildOverview,
  ParentPaymentCard,
  ParentPaymentsData,
  ParentAttendanceHistory,
  PickupAuthorizationRecord,
} from './types';

export const mockParentChildren: ParentChild[] = [
  {
    id: 'child-1',
    fullName: 'Aliyev Temur',
    birthDate: '2023-04-12',
    groupId: 'grp-1',
    groupName: 'Kichkintoylar guruhi (2-3 yosh)',
    branchId: 'branch-chilonzor',
    branchName: 'Chilonzor filiali',
    allergies: ['Asal', 'Yeryong‘oq'],
    dislikedFoods: ['Piyoz', 'Baliq'],
    foodNote: 'Iliq choy ichadi, sutli bo‘tqani yaxshi ko‘radi.',
    medicalNotes: 'Sog‘lom',
    monthlyFee: 1800000,
    emergencyPhone: '+998 90 123 45 67',
    teacherName: 'Zilola Rahimova',
    teacherPhone: '+998 90 234 11 22',
    vaccinations: [
      { name: 'Qizamiq (MMR)', date: '2024-09-12', status: 'completed' },
      { name: 'Poliomielit (OPV)', date: '2025-11-20', status: 'completed' },
    ],
  },
];

export const mockParentOverview: Record<string, ParentChildOverview> = {
  'child-1': {
    childId: 'child-1',
    date: new Date().toISOString().slice(0, 10),
    todayAttendance: {
      status: 'present',
      isPresent: true,
      temperature: 36.6,
      healthStatus: 'healthy',
      checkedBy: 'Hamshira',
      checkTime: '08:25',
      notes: 'Kayfiyati a’lo, faol.',
    },
    monthStats: {
      month: new Date().toISOString().slice(0, 7),
      presentDays: 16,
      lateDays: 1,
      absentDays: 2,
      totalDays: 19,
    },
    latestNotification: {
      id: 'notif-1',
      title: 'Kasal kunlar chegirildi',
      message: '2 kunlik sababli dars qoldirish bo‘yicha qayta hisob amalga oshirildi.',
      type: 'info',
      createdAt: new Date().toISOString(),
    },
  },
};

export const mockParentCards: ParentPaymentCard[] = [
  {
    id: 'card-demo-1',
    cardType: 'humo',
    bankName: 'Kapitalbank',
    cardNumber: '9860 1201 4455 7788',
    cardHolder: 'BOLAJON ZIYO MCHJ',
    note: 'To‘lov izohiga farzandingiz F.I.Sh. ni yozing',
  },
];

export const mockParentPayments: Record<string, ParentPaymentsData> = {
  'child-1': {
    balanceOverview: {
      monthlyFee: 1800000,
      payableAmount: 1636364,
      debtAmount: 1636364,
      pendingAmount: 0,
      lastPaymentDate: '2026-11-05',
      sickDaySummary: {
        billingMonth: new Date().toISOString().slice(0, 7),
        sickDayDeductionEnabled: true,
        sickDayDeductionMode: 'auto_daily',
        excusedDaysCount: 2,
        deductionPerDay: 81818,
        deductionAmount: 163636,
        estimatedPayable: 1636364,
      },
    },
    payments: [
      {
        id: 'pay-demo-1',
        receiptNumber: 'INV-202612-001',
        date: new Date().toISOString().slice(0, 10),
        month: 'Dekabr 2026',
        billingMonth: new Date().toISOString().slice(0, 7),
        isAutoInvoice: true,
        amount: 1636364,
        baseAmount: 1800000,
        excusedDaysCount: 2,
        deductionPerDay: 81818,
        deductionAmount: 163636,
        method: 'Bank o‘tkazmasi',
        status: 'overdue',
        payerName: 'Shavkat Rahimov',
        childName: 'Aliyev Temur',
      },
    ],
  },
};

export const mockParentAttendance: Record<string, ParentAttendanceHistory> = {
  'child-1': {
    childId: 'child-1',
    month: new Date().toISOString().slice(0, 7),
    summary: { presentDays: 16, lateDays: 1, absentDays: 2, totalDays: 19 },
    records: [
      {
        id: 'att-demo-1',
        date: new Date().toISOString().slice(0, 10),
        status: 'present',
        isPresent: true,
        temperature: 36.6,
        healthStatus: 'healthy',
        checkedBy: 'Zilola Rahimova',
        checkTime: '08:25',
        notes: 'Ertalabki filtrdan o‘tdi',
      },
    ],
  },
};

export const mockParentPickups: PickupAuthorizationRecord[] = [
  {
    id: 'pk-demo-1',
    childId: 'child-1',
    personName: 'Karimov Bahrom',
    relation: 'Amakisi',
    phone: '+998 90 555 44 33',
    passportInfo: 'AB 1234567',
    photoUrl: '',
    pickupDate: new Date().toISOString().slice(0, 10),
    expectedTime: '17:30',
    notes: 'Soat 17:30 da keladi',
    status: 'active',
    createdAt: new Date().toISOString(),
  },
];
