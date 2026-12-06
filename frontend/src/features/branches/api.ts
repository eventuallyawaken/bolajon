import { http } from '@/shared/api/http';
import type { BranchItem, CreateBranchInput } from './types';

const listeners = new Set<() => void>();

export const branchesApi = {
  async getBranchState(): Promise<{ branches: BranchItem[]; hasBranches: boolean }> {
    try {
      const res = await http.get('/branches');
      const branches: BranchItem[] = res.data.data || [];
      const hasBranches =
        typeof res.data?.hasBranches === 'boolean'
          ? res.data.hasBranches
          : branches.length > 1;
      return { branches, hasBranches };
    } catch {
      return { branches: [], hasBranches: false };
    }
  },

  async getBranches(): Promise<BranchItem[]> {
    const { branches } = await this.getBranchState();
    return branches;
  },

  async createBranch(input: CreateBranchInput): Promise<BranchItem> {
    const res = await http.post('/branches', input);
    listeners.forEach((cb) => cb());
    return res.data.data;
  },

  async deleteBranch(id: string): Promise<void> {
    await http.delete(`/branches/${id}`);
    listeners.forEach((cb) => cb());
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
