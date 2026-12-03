import { http } from '../../shared/api/http';
import {
  normalizeRole,
  useAuthStore,
  type AuthUser,
} from '../../shared/store/useAuthStore';
import type {
  ChangePasswordInput,
  LoginCredentials,
  LoginResponse,
  UpdateProfileInput,
} from './types';

function mapUser(raw: any): AuthUser {
  const role = normalizeRole(raw?.role);
  return {
    id: raw.id,
    fullName: raw.fullName || raw.name || 'Foydalanuvchi',
    phone: raw.phone || '',
    username: raw.username || null,
    email: raw.email || null,
    avatarUrl: raw.avatarUrl || null,
    role,
    rawRole: raw.role || role,
    tenantId: raw.tenantId || null,
    tenantName: raw.tenantName || raw.tenant?.name || 'Bolajon ERP',
    branchId: raw.branchId || null,
    branchName: raw.branchName || 'Asosiy filial',
    groupId: raw.groupId || undefined,
    groupName: raw.groupName || undefined,
    children: Array.isArray(raw.children) ? raw.children : undefined,
  };
}

export const authApi = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const idValue = credentials.identifier.trim();
    const res = await http.post('/auth/login', {
      login: idValue,
      phone: idValue,
      password: credentials.password,
    });

    const data = res.data?.data || res.data;
    const rawUser = data.user || data;
    const token = data.accessToken || data.token;
    const refreshToken = data.refreshToken;

    if (!token) {
      throw new Error('Serverdan token olinmadi');
    }

    return {
      user: mapUser(rawUser),
      token,
      refreshToken,
    };
  },

  async getMe(): Promise<AuthUser> {
    const res = await http.get('/auth/me');
    const raw = res.data?.data || res.data;
    return mapUser(raw);
  },

  async updateProfile(input: UpdateProfileInput): Promise<AuthUser> {
    const { user } = useAuthStore.getState();
    const res = await http.patch('/auth/profile', input);
    const updated = mapUser({ ...user, ...(res.data?.data || {}) });
    await useAuthStore.getState().updateUser(updated);
    return updated;
  },

  async changePassword(input: ChangePasswordInput): Promise<string> {
    const res = await http.post('/auth/change-password', input);
    return res.data?.message || 'Parol muvaffaqiyatli yangilandi';
  },
};
