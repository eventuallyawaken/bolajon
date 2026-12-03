import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { coreApi } from '../api/coreApi';
import { opsApi } from '../api/opsApi';

export const erpKeys = {
  dashboard: (branchId?: string | null) => ['erp', 'dashboard', branchId || 'default'] as const,
  groups: (branchId?: string | null) => ['erp', 'groups', branchId || 'default'] as const,
  branches: ['erp', 'branches'] as const,
  children: (branchId?: string | null) => ['erp', 'children', branchId || 'default'] as const,
  staff: ['erp', 'staff'] as const,
  settings: ['erp', 'settings'] as const,
  attendance: (groupId: string, date: string) => ['erp', 'attendance', groupId, date] as const,
  pickups: (date?: string) => ['erp', 'pickups', date || 'all'] as const,
  payments: ['erp', 'payments'] as const,
  paymentKpis: ['erp', 'paymentKpis'] as const,
  cards: ['erp', 'cards'] as const,
  expenses: ['erp', 'expenses'] as const,
  cashSummary: ['erp', 'cashSummary'] as const,
  warehouse: ['erp', 'warehouse'] as const,
  menu: ['erp', 'menu'] as const,
  medical: ['erp', 'medical'] as const,
};

export function useDashboard(branchId?: string | null) {
  return useQuery({ queryKey: erpKeys.dashboard(branchId), queryFn: coreApi.getDashboardStats });
}
export function useErpGroups(branchId?: string | null) {
  return useQuery({ queryKey: erpKeys.groups(branchId), queryFn: coreApi.getGroups });
}
export function useErpBranches() {
  return useQuery({ queryKey: erpKeys.branches, queryFn: coreApi.getBranches });
}
export function useErpChildren(branchId?: string | null) {
  return useQuery({ queryKey: erpKeys.children(branchId), queryFn: coreApi.getChildren });
}
export function useErpStaff() {
  return useQuery({ queryKey: erpKeys.staff, queryFn: coreApi.getStaff });
}
export function useErpSettings() {
  return useQuery({ queryKey: erpKeys.settings, queryFn: coreApi.getSettings });
}
export function useErpAttendance(groupId?: string, date?: string) {
  const d = date || new Date().toISOString().slice(0, 10);
  return useQuery({
    queryKey: erpKeys.attendance(groupId || '', d),
    queryFn: () => opsApi.getAttendance(groupId!, d),
    enabled: Boolean(groupId),
  });
}
export function useErpPickups(date?: string) {
  return useQuery({ queryKey: erpKeys.pickups(date), queryFn: () => opsApi.getPickups(date) });
}
export function useErpPayments() {
  return useQuery({ queryKey: erpKeys.payments, queryFn: () => opsApi.getPayments() });
}
export function useErpPaymentKpis() {
  return useQuery({ queryKey: erpKeys.paymentKpis, queryFn: opsApi.getPaymentKpis });
}
export function useErpCards() {
  return useQuery({ queryKey: erpKeys.cards, queryFn: opsApi.getCards });
}
export function useErpExpenses() {
  return useQuery({ queryKey: erpKeys.expenses, queryFn: opsApi.getExpenses });
}
export function useErpCashSummary() {
  return useQuery({ queryKey: erpKeys.cashSummary, queryFn: opsApi.getCashSummary });
}
export function useErpWarehouse() {
  return useQuery({ queryKey: erpKeys.warehouse, queryFn: opsApi.getWarehouseItems });
}
export function useErpMenu() {
  return useQuery({ queryKey: erpKeys.menu, queryFn: opsApi.getDailyMenu });
}
export function useErpMedical() {
  return useQuery({ queryKey: erpKeys.medical, queryFn: opsApi.getMedicalOverview });
}

export function useInvalidateErp() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['erp'] });
}

export function useConfirmPickupMutation() {
  const invalidate = useInvalidateErp();
  return useMutation({ mutationFn: (id: string) => opsApi.confirmPickup(id), onSuccess: invalidate });
}
