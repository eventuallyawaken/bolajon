import { Redirect } from 'expo-router';
import { getDefaultRouteForRole, useAuthStore } from '../src/shared/store/useAuthStore';

export default function Index() {
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href={getDefaultRouteForRole(role) as any} />;
}
