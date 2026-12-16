import { http } from '@/shared/api/http';
import type {
  CompleteHandoverInput,
  HandoverChildItem,
  HandoverPickupRecord,
} from './types';

export const handoverApi = {
  async getQueue(groupId: string, date: string): Promise<HandoverChildItem[]> {
    const res = await http.get('/handover', {
      params: { groupId: groupId || 'all', date },
    });
    return res.data?.data || [];
  },

  async completeHandover(input: CompleteHandoverInput): Promise<HandoverPickupRecord> {
    const res = await http.post('/handover/complete', input);
    return res.data?.data;
  },

  async updateNote(
    pickupId: string,
    input: { handoverNotes: string; handoverPhotoUrl?: string }
  ): Promise<HandoverPickupRecord> {
    const res = await http.patch(`/handover/${pickupId}/note`, input);
    return res.data?.data;
  },
};
