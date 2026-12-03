import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export type UserRole =
  | 'superadmin'
  | 'director'
  | 'accountant'
  | 'teacher'
  | 'nurse'
  | 'chef'
  | 'guard'
  | 'parent';

export interface AuthChildRef {
  id: string;
  fullName: string;
  groupName?: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  username?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  rawRole?: string;
  tenantId?: string | null;
  tenantName?: string;
  branchId?: string | null;
  branchName?: string;
  groupId?: string;
  groupName?: string;
  children?: AuthChildRef[];
}

const ROLE_ALIASES: Record<string, UserRole> = {
  superadmin: 'superadmin',
  director: 'director',
  direktor: 'director',
  accountant: 'accountant',
  hisobchi: 'accountant',
  teacher: 'teacher',
  tarbiyachi: 'teacher',
  nurse: 'nurse',
  hamshira: 'nurse',
  chef: 'chef',
  oshpaz: 'chef',
  bosh_oshpaz: 'chef',
  guard: 'guard',
  qorovul: 'guard',
  security: 'guard',
  qo_riqchi___qorovul: 'guard',
  parent: 'parent',
  ota_ona: 'parent',
};

export function normalizeRole(role?: string | null): UserRole {
  const key = String(role || '').toLowerCase().trim();
  return ROLE_ALIASES[key] || 'teacher';
}

export function getDefaultRouteForRole(role?: string | null): string {
  switch (normalizeRole(role)) {
    case 'superadmin':
      return '/(superadmin)/tenants';
    case 'parent':
      return '/(parent)/home';
    case 'director':
    case 'accountant':
      return '/(staff)/dashboard';
    case 'nurse':
      return '/(staff)/medical';
    case 'chef':
      return '/(staff)/warehouse';
    case 'guard':
      return '/(staff)/pickups';
    case 'teacher':
    default:
      return '/(staff)/attendance';
  }
}

export const ROLE_LABELS_UZ: Record<UserRole, string> = {
  superadmin: 'Superadmin',
  director: 'Direktor',
  accountant: 'Bosh hisobchi',
  teacher: 'Tarbiyachi',
  nurse: 'Hamshira',
  chef: 'Bosh oshpaz',
  guard: 'Qo‘riqchi / Qorovul',
  parent: 'Ota-ona',
};

interface SuperadminBackup {
  user: AuthUser;
  token: string;
  refreshToken: string | null;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  role: UserRole | null;
  activeChildId: string | null;
  activeBranchId: string | null;
  superadminSession: SuperadminBackup | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setAuth: (user: AuthUser, token: string, refreshToken?: string | null) => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => Promise<void>;
  setActiveChildId: (childId: string) => void;
  setActiveBranchId: (branchId: string | null) => void;
  startImpersonation: (user: AuthUser, token: string, refreshToken?: string | null) => Promise<void>;
  exitImpersonation: () => Promise<void>;
  logout: () => Promise<void>;
  loginAsDemo: (role: UserRole) => Promise<void>;
}

const TOKEN_KEY = 'bolajon_mobile_token';
const REFRESH_KEY = 'bolajon_mobile_refresh';
const USER_KEY = 'bolajon_mobile_user';

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  refreshToken: null,
  role: null,
  activeChildId: null,
  activeBranchId: null,
  superadminSession: null,
  isAuthenticated: false,
  hydrated: false,

  hydrate: async () => {
    try {
      const [token, refreshToken, userJson] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(REFRESH_KEY),
        SecureStore.getItemAsync(USER_KEY),
      ]);

      if (token && userJson) {
        const parsed = JSON.parse(userJson) as AuthUser;
        const normalized = normalizeRole(parsed.rawRole || parsed.role);
        set({
          user: { ...parsed, role: normalized },
          token,
          refreshToken: refreshToken || null,
          role: normalized,
          activeChildId: parsed.children?.[0]?.id || null,
          activeBranchId: parsed.branchId || null,
          isAuthenticated: true,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Ignore storage read failure
    }
    set({ hydrated: true });
  },

  setAuth: async (user, token, refreshToken = null) => {
    const normalized = normalizeRole(user.rawRole || user.role);
    const fullUser: AuthUser = { ...user, role: normalized };
    try {
      await Promise.all([
        SecureStore.setItemAsync(TOKEN_KEY, token),
        refreshToken
          ? SecureStore.setItemAsync(REFRESH_KEY, refreshToken)
          : SecureStore.deleteItemAsync(REFRESH_KEY),
        SecureStore.setItemAsync(USER_KEY, JSON.stringify(fullUser)),
      ]);
    } catch {
      // Ignore storage failures
    }
    set({
      user: fullUser,
      token,
      refreshToken,
      role: normalized,
      activeChildId: fullUser.children?.[0]?.id || null,
      activeBranchId: fullUser.branchId || null,
      isAuthenticated: true,
    });
  },

  updateUser: async (patch) => {
    const cur = get().user;
    if (!cur) return;
    const next: AuthUser = { ...cur, ...patch };
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    set({ user: next });
  },

  setActiveChildId: (childId) => set({ activeChildId: childId }),
  setActiveBranchId: (branchId) => set({ activeBranchId: branchId }),

  startImpersonation: async (user, token, refreshToken = null) => {
    const { user: curUser, token: curToken, refreshToken: curRefresh } = get();
    if (curUser && curToken && curUser.role === 'superadmin') {
      set({ superadminSession: { user: curUser, token: curToken, refreshToken: curRefresh } });
    }
    await get().setAuth(user, token, refreshToken);
  },

  exitImpersonation: async () => {
    const backup = get().superadminSession;
    if (!backup) return;
    set({ superadminSession: null });
    await get().setAuth(backup.user, backup.token, backup.refreshToken);
  },

  logout: async () => {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_KEY),
        SecureStore.deleteItemAsync(USER_KEY),
      ]);
    } catch {
      // Ignore
    }
    set({
      user: null,
      token: null,
      refreshToken: null,
      role: null,
      activeChildId: null,
      activeBranchId: null,
      superadminSession: null,
      isAuthenticated: false,
    });
  },

  loginAsDemo: async (demoRole) => {
    const demoToken = `demo_jwt_token_${demoRole}_${Date.now()}`;
    const names: Record<UserRole, { fullName: string; phone: string }> = {
      parent: { fullName: 'Shavkat Rahimov', phone: '+998 90 777 88 99' },
      teacher: { fullName: 'Zilola Rahimova', phone: '+998 90 234 11 22' },
      director: { fullName: 'Dilnoza Murodova', phone: '+998 90 123 45 67' },
      accountant: { fullName: 'Malika Karimova', phone: '+998 90 345 67 89' },
      nurse: { fullName: 'Gulnora Azizova', phone: '+998 90 456 78 90' },
      chef: { fullName: 'Rustam Qodirov', phone: '+998 90 555 22 11' },
      guard: { fullName: 'Sherzod Alimov', phone: '+998 90 666 33 22' },
      superadmin: { fullName: 'Platform Admin', phone: '+998 90 999 00 00' },
    };
    const meta = names[demoRole];
    const demoUser: AuthUser = {
      id: `usr-${demoRole}-demo`,
      fullName: meta.fullName,
      phone: meta.phone,
      username: demoRole,
      role: demoRole,
      rawRole: demoRole,
      tenantName: 'Bolajon Ziyo MTT',
      branchName: 'Chilonzor filiali',
      branchId: 'branch-chilonzor',
      groupName: demoRole === 'teacher' ? 'Kichkintoylar guruhi' : undefined,
      children:
        demoRole === 'parent'
          ? [
              { id: 'child-1', fullName: 'Aliyev Temur', groupName: 'Kichkintoylar guruhi (2-3 yosh)' },
              { id: 'child-2', fullName: 'Aliyeva Madina', groupName: 'Yulduzcha guruhi (4-5 yosh)' },
            ]
          : undefined,
    };
    await get().setAuth(demoUser, demoToken);
  },
}));
