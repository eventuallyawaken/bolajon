import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useServerConfig } from '../config/serverConfig';
import { useAuthStore } from '../store/useAuthStore';

export const isMockMode = (): boolean => useServerConfig.getState().useMock;

export const http = axios.create({
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.baseURL = useServerConfig.getState().apiUrl;
    const { token, user, activeBranchId } = useAuthStore.getState();

    if (token && !token.startsWith('demo_')) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const branchId = activeBranchId || user?.branchId;
    if (branchId) {
      config.headers['X-Branch-Id'] = branchId;
    } else if (config.headers['X-Branch-Id']) {
      delete config.headers['X-Branch-Id'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  const { refreshToken, user, setAuth, logout } = useAuthStore.getState();
  if (!refreshToken || !user) {
    await logout();
    return null;
  }

  try {
    const res = await axios.post(`${useServerConfig.getState().apiUrl}/auth/refresh`, { refreshToken }, { timeout: 10000 });
    const data = res.data?.data || res.data;
    const nextToken: string | undefined = data?.token || data?.accessToken;
    const nextRefresh: string | undefined = data?.refreshToken || refreshToken;

    if (!nextToken) {
      await logout();
      return null;
    }

    await setAuth(user, nextToken, nextRefresh);
    return nextToken;
  } catch {
    await logout();
    return null;
  }
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; error?: string }>) => {
    const status = error.response?.status;
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (status === 401 && original && !original._retry && !original.url?.includes('/auth/login')) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return http(original);
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error: unknown, fallback?: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (error.code === 'ECONNABORTED') {
      return 'Serverga ulanish vaqti tugadi. Tarmoq va server manzilini tekshiring.';
    }
    if (error.message === 'Network Error') {
      return 'Server bilan aloqa yo‘q. Server manzilini yoki Wi-Fi tarmog‘ini tekshiring.';
    }
  }
  if (error instanceof Error) return error.message;
  return fallback || 'Kutilmagan xatolik yuz berdi.';
}
