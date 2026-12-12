import { http } from '../../../shared/api/http';
import { useServerConfig } from '../../../shared/config/serverConfig';
import type {
  AdmitChildInput,
  DashboardData,
  ErpBranch,
  ErpChild,
  ErpGroup,
  KindergartenSettingsData,
  StaffFormInput,
  StaffMemberItem,
} from '../types';

export const coreApi = {
  async getDashboardStats(): Promise<DashboardData> {
    if (useServerConfig.getState().useMock) {
      return {
        hasBranches: false,
        organizationName: 'Bolajon Ziyo MTT',
        branchName: '',
        greetingUser: 'Direktor',
        todayDate: new Date().toISOString().slice(0, 10),
        kpis: [
          { id: '1', label: 'Jami bolalar', value: '48', subValue: 'Faol tarbiyalanuvchilar' },
          { id: '2', label: 'Bugungi davomat', value: '91%', subValue: '44/48 kelgan' },
          { id: '3', label: 'Tarbiyachilar', value: '8', subValue: 'Faol xodimlar' },
          { id: '4', label: 'Oylik tushum', value: '52 400 000 so‘m', subValue: 'Kassa va bank' },
        ],
        groupAttendance: [
          { id: 'g1', groupName: 'Kichkintoylar', presentCount: 15, totalCount: 16, percent: 94, teacherName: 'Zilola Rahimova' },
          { id: 'g2', groupName: 'Yulduzcha', presentCount: 16, totalCount: 18, percent: 89, teacherName: 'Madina Karimova' },
        ],
        recentPayments: [],
        financeSummary: {
          monthlyRevenue: 52400000,
          monthlyExpenses: 18200000,
          pendingReceiptsCount: 3,
          totalDebt: 5400000,
          netBalance: 34200000,
        },
      };
    }
    const res = await http.get('/dashboard/stats');
    const d = res.data?.data || {};
    const hasBranches = Boolean(d.hasBranches);
    if (d.kpis) {
      return {
        ...d,
        hasBranches,
        organizationName: d.organizationName || 'Bolajon ERP',
        branchName: hasBranches ? d.branchName || '' : '',
      };
    }
    return {
      hasBranches,
      organizationName: d.organizationName || 'Bolajon ERP',
      branchName: hasBranches ? d.branchName || '' : '',
      greetingUser: d.greetingUser || 'Rahbariyat',
      todayDate: new Date().toISOString().slice(0, 10),
      kpis: [
        { id: '1', label: 'Jami bolalar', value: String(d.totalChildren || 0), subValue: 'Faol' },
        { id: '2', label: 'Davomat', value: `${d.todayAttendancePercent || 0}%`, subValue: 'Bugun' },
        { id: '3', label: 'Xodimlar', value: String(d.totalTeachers || 0), subValue: 'Shtat' },
        { id: '4', label: 'Tushum', value: `${Number(d.monthlyRevenue || 0).toLocaleString()} so‘m`, subValue: 'Joriy oy' },
      ],
      groupAttendance: d.groupAttendance || [],
      recentPayments: d.recentPayments || [],
      financeSummary: d.financeSummary,
    };
  },

  async getGroups(): Promise<ErpGroup[]> {
    if (useServerConfig.getState().useMock) {
      return [
        { id: 'grp-1', name: 'Kichkintoylar', ageRange: '2-3 yosh', roomNumber: '101', mainTeacher: 'Zilola Rahimova', capacity: 20, currentCount: 16 },
        { id: 'grp-2', name: 'Yulduzcha', ageRange: '4-5 yosh', roomNumber: '102', mainTeacher: 'Madina Karimova', capacity: 25, currentCount: 18 },
      ];
    }
    const res = await http.get('/groups');
    return (res.data?.data || []).map((g: any) => ({
      id: g.id,
      name: g.name,
      ageRange: g.ageRange || '',
      roomNumber: g.roomNumber || '',
      mainTeacher: g.mainTeacherName || g.mainTeacher || '',
      capacity: Number(g.capacity || 25),
      currentCount: Number(g.currentCount || 0),
    }));
  },

  async createGroup(input: { name: string; ageRange: string; roomNumber: string; mainTeacher: string; capacity: number }) {
    const res = await http.post('/groups', { ...input, mainTeacherName: input.mainTeacher });
    return res.data?.data;
  },

  async updateGroup(id: string, input: { name?: string; ageRange?: string; roomNumber?: string; mainTeacher?: string; capacity?: number }) {
    const res = await http.put(`/groups/${id}`, {
      ...input,
      ...(input.mainTeacher ? { mainTeacherName: input.mainTeacher } : {}),
    });
    return res.data?.data;
  },

  async deleteGroup(id: string) {
    await http.delete(`/groups/${id}`);
  },

  async getBranches(): Promise<ErpBranch[]> {
    if (useServerConfig.getState().useMock) {
      return [{ id: 'branch-chilonzor', name: 'Chilonzor filiali', address: '9-mavze', manager: 'Dilnoza Murodova', phone: '+998 90 123 45 67', capacity: 120, status: 'active' }];
    }
    try {
      const res = await http.get('/branches');
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createBranch(input: { name: string; address: string; manager: string; phone: string; capacity: number }) {
    const res = await http.post('/branches', input);
    return res.data?.data;
  },

  async deleteBranch(id: string) {
    await http.delete(`/branches/${id}`);
  },

  async getChildren(): Promise<ErpChild[]> {
    if (useServerConfig.getState().useMock) {
      return [
        {
          id: 'child-1',
          fullName: 'Aliyev Temur',
          birthDate: '2023-04-12',
          gender: 'male',
          groupName: 'Kichkintoylar',
          parentName: 'Shavkat Rahimov',
          parentPhone: '+998 90 777 88 99',
          parentUsername: 'shavkat',
          monthlyFee: 1800000,
          allergies: 'Asal',
          dislikedFoods: 'Piyoz',
          foodNote: 'Iliq choy',
          status: 'active',
        },
      ];
    }
    const res = await http.get('/children');
    return (res.data?.data || []).map((c: any) => ({
      ...c,
      monthlyFee: Number(c.monthlyFee ?? 1800000),
      allergies: c.allergies || '',
      dislikedFoods: c.dislikedFoods || '',
      foodNote: c.foodNote || '',
    }));
  },

  async createChild(input: AdmitChildInput) {
    const res = await http.post('/children', { ...input, parentRelation: 'Ota-onasi' });
    return res.data?.data;
  },

  async deleteChild(id: string) {
    await http.delete(`/children/${id}`);
  },

  async getStaff(): Promise<StaffMemberItem[]> {
    if (useServerConfig.getState().useMock) {
      return [
        { id: 'st-1', fullName: 'Zilola Rahimova', role: 'Tarbiyachi', phone: '+998 90 234 11 22', username: 'zilola', salary: 3500000, status: 'active', groupAssigned: 'Kichkintoylar' },
      ];
    }
    const res = await http.get('/staff');
    return res.data?.data || [];
  },

  async createStaff(input: StaffFormInput) {
    const res = await http.post('/staff', input);
    return res.data?.data;
  },

  async updateStaff(id: string, input: Partial<StaffFormInput>) {
    const res = await http.put(`/staff/${id}`, input);
    return res.data?.data;
  },

  async deleteStaff(id: string) {
    await http.delete(`/staff/${id}`);
  },

  async getSettings(): Promise<KindergartenSettingsData> {
    if (useServerConfig.getState().useMock) {
      return {
        orgName: 'Bolajon Ziyo MTT',
        phone: '+998 90 123 45 67',
        address: 'Toshkent sh., Chilonzor',
        monthlyFee: 1800000,
        autoInvoiceOnFirstDay: true,
        sickDayDeductionEnabled: true,
        sickDayDeductionMode: 'auto_daily',
        sickDayFixedAmount: 35000,
        billingWorkDaysPerMonth: 22,
        telegramBotEnabled: true,
        autoRemindDebtors: true,
        debtReminderDayOfMonth: 5,
        directorDailySummaryEnabled: true,
        parentDailyReportEnabled: true,
        camerasEnabled: true,
        hideCamerasOnWeekends: true,
      };
    }
    const res = await http.get('/settings');
    return res.data?.data;
  },

  async updateSettings(input: Partial<KindergartenSettingsData>) {
    const res = await http.put('/settings', input);
    return res.data?.data;
  },
};
