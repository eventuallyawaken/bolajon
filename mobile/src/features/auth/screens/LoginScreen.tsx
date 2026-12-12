import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { Server, WifiOff } from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import {
  useAuthStore,
  getDefaultRouteForRole,
  type UserRole,
} from '../../../shared/store/useAuthStore';
import { useServerConfig } from '../../../shared/config/serverConfig';
import { authApi } from '../api';
import { extractApiError } from '../../../shared/api/http';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';
import { ThemeToggle } from '../../../shared/ui/ThemeToggle';
import { ServerConfigModal } from '../components/ServerConfigModal';
import { QuickAccountsCard } from '../components/QuickAccountsCard';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Login, telefon raqam yoki emailni kiriting'),
  password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo‘lishi kerak'),
});

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const c = useThemeColors();
  const { setAuth, loginAsDemo } = useAuthStore();
  const { apiUrl, useMock } = useServerConfig();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  const onSubmit = async () => {
    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      const errs: { identifier?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'identifier') errs.identifier = issue.message;
        if (issue.path[0] === 'password') errs.password = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      if (useMock) {
        const val = parsed.data.identifier.toLowerCase();
        let demoRole: UserRole = 'parent';
        if (val.includes('123 45 66') || val.includes('123 45 67') || val.includes('direk')) demoRole = 'director';
        else if (val.includes('456 33 44') || val.includes('345 67 89') || val.includes('hisob')) demoRole = 'accountant';
        else if (val.includes('567 44 55') || val.includes('456 78 90') || val.includes('hamsh')) demoRole = 'nurse';
        else if (val.includes('000 00 01') || val.includes('super')) demoRole = 'superadmin';
        else if (val.includes('oshpaz') || val.includes('chef')) demoRole = 'chef';
        else if (val.includes('qorovul') || val.includes('guard')) demoRole = 'guard';
        else if (val.includes('234 11 22') || val.includes('tarbi')) demoRole = 'teacher';
        await loginAsDemo(demoRole);
        router.replace(getDefaultRouteForRole(demoRole) as any);
        return;
      }

      const res = await authApi.login({
        identifier: parsed.data.identifier,
        password: parsed.data.password,
      });
      await setAuth(res.user, res.token, res.refreshToken || null);
      router.replace(getDefaultRouteForRole(res.user.role) as any);
    } catch (error) {
      Alert.alert('Kirishda xatolik', extractApiError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAccount = async (role: UserRole, presetId: string) => {
    if (useMock) {
      setLoading(true);
      await loginAsDemo(role);
      setLoading(false);
      router.replace(getDefaultRouteForRole(role) as any);
      return;
    }
    setIdentifier(presetId);
    setPassword('Password123!');
    setFieldErrors({});
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: c.canvas }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity
              onPress={() => setServerModalVisible(true)}
              style={[styles.serverPill, { backgroundColor: c.surface, borderColor: c.borderLight }]}
            >
              {useMock ? <WifiOff size={14} color={c.warning} /> : <Server size={14} color={c.primary} />}
              <Text style={[styles.serverPillText, { color: c.textSecondary }]} numberOfLines={1}>
                {useMock ? 'Offline Demo' : apiUrl.replace(/^https?:\/\//, '').slice(0, 26)}
              </Text>
            </TouchableOpacity>
            <ThemeToggle />
          </View>

          <View style={styles.brandSection}>
            <View style={[styles.logoBox, { backgroundColor: c.primary }]}>
              <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
                <Circle cx={12} cy={12} r={9} stroke="#FFFFFF" strokeWidth={2.2} />
                <Circle cx={12} cy={12} r={3} stroke="#FFFFFF" strokeWidth={2.2} />
                <Path
                  d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
                  stroke="#FFFFFF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </Svg>
            </View>
            <Text style={[styles.appName, { color: c.textPrimary }]}>Bolajon ERP</Text>
            <Text style={[styles.tagline, { color: c.textSecondary }]}>
              Xodimlar va ota-onalar uchun yagona mobil kabinet
            </Text>
          </View>

          <View style={[styles.formCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Tizimga kirish</Text>

            <Input
              label="Login, telefon raqam yoki email"
              placeholder="Masalan: +998 90 123 45 66"
              autoCapitalize="none"
              autoCorrect={false}
              value={identifier}
              onChangeText={setIdentifier}
              error={fieldErrors.identifier}
            />

            <Input
              label="Parol"
              placeholder="••••••••"
              isPassword
              value={password}
              onChangeText={setPassword}
              error={fieldErrors.password}
            />

            <Button title="Kirish" onPress={onSubmit} loading={loading} size="lg" style={{ marginTop: spacing.xs }} />
          </View>

          <QuickAccountsCard useMock={useMock} onSelect={handleQuickAccount} />
        </ScrollView>
      </KeyboardAvoidingView>

      <ServerConfigModal visible={serverModalVisible} onClose={() => setServerModalVisible(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md, gap: spacing.sm },
  serverPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, maxWidth: '72%' },
  serverPillText: { fontSize: 11, fontWeight: '600' },
  brandSection: { alignItems: 'center', marginBottom: spacing.xl },
  logoBox: { width: 64, height: 64, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  logoIconText: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  appName: { fontSize: typography.xxl, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: typography.sm, marginTop: 4, textAlign: 'center' },
  formCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl, marginBottom: spacing.lg },
  cardTitle: { fontSize: typography.lg, fontWeight: '700', marginBottom: spacing.md },
});
