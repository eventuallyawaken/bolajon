import { useEffect, useState } from 'react';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { branchesApi } from '@/features/branches/api';

/**
 * Returns a reactive key that changes whenever the active branch changes
 * or branches are added/deleted, ensuring all ERP pages stay in sync.
 */
export function useBranchSync(): string {
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    return branchesApi.subscribe(() => setRev((r) => r + 1));
  }, []);

  return `${activeBranchId || 'all'}:${rev}`;
}
