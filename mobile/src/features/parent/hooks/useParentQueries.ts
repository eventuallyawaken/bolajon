import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parentApi } from '../api';
import type {
  CreatePickupInput,
  SubmitReceiptInput,
  UpdateFoodPreferencesInput,
} from '../types';

export const parentQueryKeys = {
  children: ['parent', 'children'] as const,
  overview: (childId: string) => ['parent', 'overview', childId] as const,
  attendance: (childId: string, month?: string) => ['parent', 'attendance', childId, month] as const,
  menu: (childId?: string) => ['parent', 'menu', childId] as const,
  payments: (childId: string) => ['parent', 'payments', childId] as const,
  cards: (childId?: string) => ['parent', 'cards', childId] as const,
  pickups: (childId: string) => ['parent', 'pickups', childId] as const,
};

export function useParentChildren() {
  return useQuery({
    queryKey: parentQueryKeys.children,
    queryFn: parentApi.getChildren,
  });
}

export function useChildOverview(childId?: string) {
  return useQuery({
    queryKey: parentQueryKeys.overview(childId || ''),
    queryFn: () => parentApi.getChildOverview(childId!),
    enabled: Boolean(childId),
  });
}

export function useChildAttendanceHistory(childId?: string, month?: string) {
  return useQuery({
    queryKey: parentQueryKeys.attendance(childId || '', month),
    queryFn: () => parentApi.getChildAttendanceHistory(childId!, month),
    enabled: Boolean(childId),
  });
}

export function useParentMenu(childId?: string) {
  return useQuery({
    queryKey: parentQueryKeys.menu(childId),
    queryFn: () => parentApi.getMenu(childId),
    enabled: Boolean(childId),
  });
}

export function useChildPayments(childId?: string) {
  return useQuery({
    queryKey: parentQueryKeys.payments(childId || ''),
    queryFn: () => parentApi.getPayments(childId!),
    enabled: Boolean(childId),
  });
}

export function useParentPaymentCards(childId?: string) {
  return useQuery({
    queryKey: parentQueryKeys.cards(childId),
    queryFn: () => parentApi.getPaymentCards(childId),
    enabled: Boolean(childId),
  });
}

export function useChildPickups(childId?: string) {
  return useQuery({
    queryKey: parentQueryKeys.pickups(childId || ''),
    queryFn: () => parentApi.getChildPickups(childId!),
    enabled: Boolean(childId),
  });
}

export function useSubmitReceiptMutation(childId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitReceiptInput) => parentApi.submitReceipt(childId!, input),
    onSuccess: () => {
      if (childId) qc.invalidateQueries({ queryKey: parentQueryKeys.payments(childId) });
    },
  });
}

export function useAbsenceNoticeMutation(childId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; reason: string }) =>
      parentApi.submitAbsenceNotice(childId!, input),
    onSuccess: () => {
      if (childId) {
        qc.invalidateQueries({ queryKey: parentQueryKeys.overview(childId) });
        qc.invalidateQueries({ queryKey: ['parent', 'attendance', childId] });
        qc.invalidateQueries({ queryKey: parentQueryKeys.payments(childId) });
      }
    },
  });
}

export function useUpdatePreferencesMutation(childId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateFoodPreferencesInput) =>
      parentApi.updateChildPreferences(childId!, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: parentQueryKeys.children });
      if (childId) qc.invalidateQueries({ queryKey: parentQueryKeys.menu(childId) });
    },
  });
}

export function useCreatePickupMutation(childId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePickupInput) => parentApi.createChildPickup(childId!, input),
    onSuccess: () => {
      if (childId) qc.invalidateQueries({ queryKey: parentQueryKeys.pickups(childId) });
    },
  });
}

export function useCancelPickupMutation(childId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (pickupId: string) => parentApi.cancelChildPickup(childId!, pickupId),
    onSuccess: () => {
      if (childId) qc.invalidateQueries({ queryKey: parentQueryKeys.pickups(childId) });
    },
  });
}
