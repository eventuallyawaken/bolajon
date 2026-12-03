import { http } from '../../shared/api/http';
import { useServerConfig } from '../../shared/config/serverConfig';
import { mockParentMenu } from './mockMenu';
import {
  mockParentAttendance,
  mockParentCards,
  mockParentChildren,
  mockParentOverview,
  mockParentPayments,
  mockParentPickups,
} from './mock';
import type {
  CreatePickupInput,
  ParentAttendanceHistory,
  ParentChild,
  ParentChildOverview,
  ParentMenuMeal,
  ParentPaymentCard,
  ParentPaymentItem,
  ParentPaymentsData,
  PickupAuthorizationRecord,
  SubmitReceiptInput,
  UpdateFoodPreferencesInput,
} from './types';

function splitCsv(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === 'string') {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function mapChild(c: any): ParentChild {
  return {
    id: c.id,
    fullName: c.fullName,
    birthDate: c.birthDate || '',
    gender: c.gender,
    groupId: c.groupId || '',
    groupName: c.groupName || 'Guruh',
    branchId: c.branchId || '',
    branchName: c.branchName || 'Asosiy filial',
    allergies: splitCsv(c.allergies),
    dislikedFoods: splitCsv(c.dislikedFoods),
    foodNote: c.foodNote || '',
    medicalNotes: c.medicalNotes || '',
    monthlyFee: Number(c.monthlyFee ?? 1800000),
    emergencyPhone: c.emergencyPhone || '',
    teacherName: c.teacherName || 'Tarbiyachi',
    teacherPhone: c.teacherPhone || '',
    vaccinations: Array.isArray(c.vaccinations) ? c.vaccinations : [],
    medicalRecords: Array.isArray(c.medicalRecords) ? c.medicalRecords : [],
  };
}

export const parentApi = {
  async getChildren(): Promise<ParentChild[]> {
    if (useServerConfig.getState().useMock) return mockParentChildren;
    const res = await http.get('/parent/children');
    const list: any[] = res.data?.data || [];
    return list.map(mapChild);
  },

  async getChildOverview(childId: string): Promise<ParentChildOverview> {
    if (useServerConfig.getState().useMock) {
      return mockParentOverview[childId] || mockParentOverview['child-1'];
    }
    const res = await http.get(`/parent/children/${childId}/overview`);
    return res.data.data;
  },

  async getChildAttendanceHistory(childId: string, month?: string): Promise<ParentAttendanceHistory> {
    if (useServerConfig.getState().useMock) {
      return mockParentAttendance[childId] || mockParentAttendance['child-1'];
    }
    const res = await http.get(`/parent/children/${childId}/attendance`, {
      params: month ? { month } : undefined,
    });
    return res.data.data;
  },

  async getMenu(childId?: string): Promise<ParentMenuMeal[]> {
    if (useServerConfig.getState().useMock) return mockParentMenu;
    const res = await http.get('/parent/menu', {
      params: childId ? { childId } : undefined,
    });
    return res.data?.data || [];
  },

  async getPayments(childId: string): Promise<ParentPaymentsData> {
    if (useServerConfig.getState().useMock) {
      return mockParentPayments[childId] || mockParentPayments['child-1'];
    }
    const res = await http.get(`/parent/children/${childId}/payments`);
    return res.data.data;
  },

  async getPaymentCards(childId?: string): Promise<ParentPaymentCard[]> {
    if (useServerConfig.getState().useMock) return mockParentCards;
    const res = await http.get('/parent/payment-cards', {
      params: childId ? { childId } : undefined,
    });
    return res.data?.data || [];
  },

  async submitReceipt(childId: string, input: SubmitReceiptInput): Promise<ParentPaymentItem> {
    if (useServerConfig.getState().useMock) {
      return {
        id: `pay-${Date.now()}`,
        receiptNumber: `CHK-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString().slice(0, 10),
        month: input.month || 'Joriy oy',
        amount: input.amount,
        method: 'Bank o‘tkazmasi',
        status: 'pending',
        payerName: 'Ota-ona',
        childName: 'Farzand',
      };
    }
    const res = await http.post(`/parent/children/${childId}/submit-receipt`, input);
    return res.data.data;
  },

  async submitAbsenceNotice(childId: string, input: { date: string; reason: string }): Promise<void> {
    if (useServerConfig.getState().useMock) return;
    await http.post(`/parent/children/${childId}/absence-notice`, input);
  },

  async updateChildPreferences(
    childId: string,
    input: UpdateFoodPreferencesInput
  ): Promise<{ id: string; allergies: string[]; dislikedFoods: string[]; foodNote: string }> {
    if (useServerConfig.getState().useMock) {
      return {
        id: childId,
        allergies: splitCsv(input.allergies),
        dislikedFoods: splitCsv(input.dislikedFoods),
        foodNote: input.foodNote || '',
      };
    }
    const res = await http.patch(`/parent/children/${childId}/preferences`, input);
    return res.data.data;
  },

  async getChildPickups(childId: string): Promise<PickupAuthorizationRecord[]> {
    if (useServerConfig.getState().useMock) return mockParentPickups;
    const res = await http.get(`/parent/children/${childId}/pickups`);
    return res.data?.data || [];
  },

  async createChildPickup(childId: string, input: CreatePickupInput): Promise<PickupAuthorizationRecord> {
    if (useServerConfig.getState().useMock) {
      return {
        id: `pk-${Date.now()}`,
        childId,
        personName: input.personName,
        relation: input.relation,
        phone: input.phone,
        passportInfo: input.passportInfo || '',
        photoUrl: input.photoUrl || '',
        pickupDate: input.pickupDate || new Date().toISOString().slice(0, 10),
        expectedTime: input.expectedTime || '',
        notes: input.notes || '',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
    }
    const res = await http.post(`/parent/children/${childId}/pickups`, input);
    return res.data.data;
  },

  async cancelChildPickup(childId: string, pickupId: string): Promise<void> {
    if (useServerConfig.getState().useMock) return;
    await http.delete(`/parent/children/${childId}/pickups/${pickupId}`);
  },
};
