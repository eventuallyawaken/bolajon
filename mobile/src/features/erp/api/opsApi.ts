import { http } from '../../../shared/api/http';
import { useServerConfig } from '../../../shared/config/serverConfig';
import type {
  AttendanceRecordItem,
  CashSummaryData,
  DailyMenuItem,
  ErpPaymentItem,
  ExpenseItem,
  MedicalOverviewResponse,
  PaymentCardItem,
  PaymentKpisData,
  StaffPickupItem,
  StockItem,
} from '../types';

export const opsApi = {
  async getAttendance(groupId: string, date: string): Promise<AttendanceRecordItem[]> {
    if (useServerConfig.getState().useMock) {
      return [
        {
          id: 'att-1',
          childId: 'child-1',
          childName: 'Aliyev Temur',
          groupName: 'Kichkintoylar',
          isPresent: true,
          status: 'present',
          temperature: 36.6,
          healthStatus: 'healthy',
          notes: '',
          allergies: ['Asal'],
          dislikedFoods: ['Piyoz'],
          foodNote: 'Iliq choy',
        },
      ];
    }
    const res = await http.get('/attendance', { params: { groupId, date } });
    return (res.data?.data || []).map((r: any) => ({
      id: r.id,
      childId: r.childId,
      childName: r.childName || 'Tarbiyalanuvchi',
      groupName: r.groupName || '',
      isPresent: Boolean(r.isPresent),
      status: r.status || (r.isPresent ? 'present' : 'absent'),
      temperature: Number(r.temperature ?? 36.6),
      healthStatus: r.healthStatus || 'healthy',
      notes: r.notes || '',
      allergies: Array.isArray(r.allergies) ? r.allergies : [],
      dislikedFoods: Array.isArray(r.dislikedFoods) ? r.dislikedFoods : [],
      foodNote: r.foodNote || '',
    }));
  },

  async saveAttendance(groupId: string, date: string, records: AttendanceRecordItem[]) {
    if (useServerConfig.getState().useMock) return { message: 'Demo saqlandi' };
    const res = await http.post('/attendance/save', {
      groupId,
      date,
      autoDeductWarehouse: true,
      records: records.map((r) => ({
        childId: r.childId,
        isPresent: r.status === 'present' || r.status === 'late',
        status: r.status,
        temperature: r.temperature || 36.6,
        healthStatus: r.healthStatus || 'healthy',
        notes: r.notes || '',
      })),
    });
    return res.data;
  },

  async markAllPresent(groupId: string, date: string) {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.post('/attendance/mark-all-present', { groupId, date });
    return res.data?.data || [];
  },

  async sendAttendanceSms(groupId: string, date: string) {
    const res = await http.post('/attendance/send-sms', { groupId, date });
    return { message: res.data?.message || 'Xabarlar yuborildi' };
  },

  async getPickups(date?: string, groupId?: string): Promise<StaffPickupItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/attendance/pickups', { params: { date, groupId } });
    return res.data?.data || [];
  },

  async confirmPickup(id: string) {
    const res = await http.patch(`/attendance/pickups/${id}/confirm`);
    return res.data?.data;
  },

  async getPayments(search?: string): Promise<ErpPaymentItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/payments', { params: search ? { search } : undefined });
    return res.data?.data || [];
  },

  async getPaymentKpis(): Promise<PaymentKpisData> {
    if (useServerConfig.getState().useMock) {
      return { totalRevenue: 0, monthlyTarget: 0, collectedCount: 0, debtorCount: 0, totalDebt: 0, pendingCount: 0, pendingAmount: 0, rejectedCount: 0 };
    }
    const res = await http.get('/payments/kpis');
    return res.data?.data;
  },

  async createPayment(input: { childId?: string; childName: string; groupName: string; amount: number; month: string; method: string }) {
    const res = await http.post('/payments', input);
    return res.data?.data;
  },

  async approvePayment(id: string) {
    const res = await http.patch(`/payments/${id}/approve`);
    return res.data?.data;
  },

  async rejectPayment(id: string, reason: string) {
    const res = await http.patch(`/payments/${id}/reject`, { reason });
    return res.data?.data;
  },

  async generateMonthlyInvoices() {
    const res = await http.post('/payments/generate-monthly', {});
    return { message: res.data?.message || 'Oylik hisoblar yaratildi' };
  },

  async recalculateInvoices() {
    const res = await http.post('/payments/recalculate', {});
    return { message: res.data?.message || 'To‘lovlar qayta hisoblandi' };
  },

  async remindDebtors() {
    const res = await http.post('/payments/remind-debtors', {});
    return { message: res.data?.message || 'Qarzdorlarga eslatma yuborildi' };
  },

  async getCards(): Promise<PaymentCardItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/payments/cards');
    return res.data?.data || [];
  },

  async createCard(input: { cardType: string; bankName: string; cardNumber: string; cardHolder: string; note?: string }) {
    const res = await http.post('/payments/cards', { ...input, isActive: true });
    return res.data?.data;
  },

  async toggleCard(id: string, isActive: boolean) {
    const res = await http.patch(`/payments/cards/${id}`, { isActive });
    return res.data?.data;
  },

  async deleteCard(id: string) {
    await http.delete(`/payments/cards/${id}`);
  },

  async getExpenses(): Promise<ExpenseItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/expenses');
    return res.data?.data || [];
  },

  async getCashSummary(): Promise<CashSummaryData> {
    if (useServerConfig.getState().useMock) return { cashBalance: 0, bankBalance: 0, totalSpentThisMonth: 0 };
    const res = await http.get('/expenses/summary');
    return res.data?.data;
  },

  async createExpense(input: { title: string; category: string; amount: number; recipient: string; paymentMethod: string; notes?: string }) {
    const res = await http.post('/expenses', input);
    return res.data?.data;
  },

  async getWarehouseItems(): Promise<StockItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/warehouse/items');
    return res.data?.data || [];
  },

  async addStockItem(input: { name: string; category: string; quantity: number; unit: string; minThreshold: number }) {
    const res = await http.post('/warehouse/items', input);
    return res.data?.data;
  },

  async deleteStockItem(id: string) {
    await http.delete(`/warehouse/items/${id}`);
  },

  async getDailyMenu(): Promise<DailyMenuItem[]> {
    if (useServerConfig.getState().useMock) return [];
    const res = await http.get('/warehouse/menu');
    return res.data?.data || [];
  },

  async addMenuItem(input: { mealType: string; dishName: string; description: string; calories: string; time: string; ingredients: any[] }) {
    const res = await http.post('/warehouse/menu', input);
    return res.data?.data;
  },

  async deleteMenuItem(id: string) {
    await http.delete(`/warehouse/menu/${id}`);
  },

  async getMedicalOverview(): Promise<MedicalOverviewResponse> {
    if (useServerConfig.getState().useMock) {
      return {
        todayDate: new Date().toISOString().slice(0, 10),
        kpis: { totalChildren: 48, checkedTodayCount: 44, flaggedCount: 1, allergyChildrenCount: 2, recordsTotalCount: 10 },
        flaggedAttendances: [],
        allergyChildren: [],
        childrenList: [],
        recentRecords: [],
      };
    }
    const res = await http.get('/medical/overview');
    return res.data?.data;
  },

  async createMedicalRecord(input: { childId: string; recordType: string; description: string; checkedAt?: string; absentFrom?: string; absentTo?: string }) {
    const res = await http.post('/medical/records', input);
    return res.data?.data;
  },

  async updateChildMedical(childId: string, input: { allergies?: string | null; medicalNotes?: string | null }) {
    const res = await http.patch(`/medical/children/${childId}`, input);
    return res.data?.data;
  },
};
