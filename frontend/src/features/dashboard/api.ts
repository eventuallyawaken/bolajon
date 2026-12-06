import { http } from '@/shared/api/http';
import { useAuthStore } from '@/shared/store/useAuthStore';
import type { DashboardData } from './types';

export const dashboardApi = {
  async getDashboardData(): Promise<DashboardData> {
    const state = useAuthStore.getState();
    const orgName = state.tenant?.name || state.user?.tenantName || 'Bolajon ERP';
    const fallbackUser = state.user?.fullName || 'Foydalanuvchi';

    try {
      const res = await http.get('/dashboard/stats');
      const d = res.data.data;
      const hasBranches = Boolean(d?.hasBranches);
      if (d && d.kpis) {
        return {
          ...d,
          hasBranches,
          organizationName: d.organizationName || orgName,
          branchName: hasBranches ? d.branchName || '' : '',
        };
      }
      return {
        hasBranches,
        organizationName: d?.organizationName || orgName,
        branchName: hasBranches ? d?.branchName || '' : '',
        greetingUser: d?.greetingUser || fallbackUser,
        todayDate: new Date().toLocaleDateString('uz-UZ'),
        kpis: [
          { id: '1', label: 'Jami bolalar', value: String(d?.totalChildren || 0), subValue: 'Faol tarbiyalanuvchilar', colorClass: 'teal' },
          { id: '2', label: 'Bugungi davomat', value: `${d?.todayAttendancePercent || 0}%`, subValue: 'Kelgan bolalar', colorClass: 'green' },
          { id: '3', label: 'Tarbiyachilar', value: String(d?.totalTeachers || 0), subValue: 'Faol pedagoglar', colorClass: 'blue' },
          { id: '4', label: 'Oylik tushum', value: `${Number(d?.monthlyRevenue || 0).toLocaleString()} so‘m`, subValue: 'Kassa va bank', colorClass: 'amber' },
        ],
        recentPayments: d?.recentPayments || [],
        groupAttendance: d?.groupAttendance || [],
      };
    } catch {
      return {
        hasBranches: false,
        organizationName: orgName,
        branchName: '',
        greetingUser: fallbackUser,
        todayDate: new Date().toLocaleDateString('uz-UZ'),
        kpis: [
          { id: '1', label: 'Jami bolalar', value: '0', subValue: 'Faol tarbiyalanuvchilar', colorClass: 'teal' },
          { id: '2', label: 'Bugungi davomat', value: '0%', subValue: 'Kelgan bolalar', colorClass: 'green' },
          { id: '3', label: 'Tarbiyachilar', value: '0', subValue: 'Faol pedagoglar', colorClass: 'blue' },
          { id: '4', label: 'Oylik tushum', value: '0 so‘m', subValue: 'Kassa va bank', colorClass: 'amber' },
        ],
        recentPayments: [],
        groupAttendance: [],
      };
    }
  },
};
