import type { AuthUser, UserRole } from '../../shared/store/useAuthStore';

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  token: string;
  refreshToken?: string;
}

export interface UpdateProfileInput {
  fullName?: string;
  phone?: string;
  email?: string | null;
  avatarUrl?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface AuthState {
  user: AuthUser | null;
  role: UserRole | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
