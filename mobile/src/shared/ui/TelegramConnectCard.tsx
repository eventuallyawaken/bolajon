import React, { useState, useEffect } from 'react';
import { View, Text, Linking, Alert, StyleSheet } from 'react-native';
import { Send, CheckCircle2, RefreshCw, Unlink, ExternalLink } from 'lucide-react-native';
import { radius, spacing, typography } from '../theme/tokens';
import { useThemeColors } from '../theme/useThemeStore';
import { telegramApi, type TelegramStatusInfo } from '../api/sharedServices';
import { extractApiError } from '../api/http';
import { useServerConfig } from '../config/serverConfig';
import { Button } from './Button';

export const TelegramConnectCard: React.FC = () => {
  const c = useThemeColors();
  const useMock = useServerConfig((s) => s.useMock);
  const [status, setStatus] = useState<TelegramStatusInfo | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStatus = async () => {
    try {
      const data = await telegramApi.getStatus();
      setStatus(data);
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    void loadStatus();
  }, [useMock]);

  const handleConnect = async () => {
    if (useMock) {
      Alert.alert('Demo rejim', 'Haqiqiy Telegram ulanishi uchun serverga ulaning.');
      return;
    }
    setLoading(true);
    try {
      let url = status?.deepLink || status?.botStartLink;
      if (!url) {
        const res = await telegramApi.regenerateLinkToken();
        url = res.deepLink;
      }
      if (url) {
        await Linking.openURL(url);
      }
      await loadStatus();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    if (useMock) {
      Alert.alert('Demo', 'Offline rejimda test xabar yuborilmaydi.');
      return;
    }
    setLoading(true);
    try {
      const res = await telegramApi.sendTest();
      Alert.alert('Telegram Bot', res.message);
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleUnlink = async () => {
    setLoading(true);
    try {
      await telegramApi.unlink();
      await loadStatus();
      Alert.alert('Uzildi', 'Telegram bot ulanishi bekor qilindi.');
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const isConnected = Boolean(status?.isConnected);

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: isConnected ? c.successBg : c.infoBg }]}>
          {isConnected ? <CheckCircle2 size={18} color={c.success} /> : <Send size={18} color={c.info} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: c.textPrimary }]}>
            Telegram Bot (@{status?.botUsername || 'furqat_kindergartenbot'})
          </Text>
          <Text style={[styles.sub, { color: isConnected ? c.successText : c.textSecondary }]}>
            {isConnected
              ? 'Ulangan — keldi-ketdi, qarz eslatmalari va hisobotlar faol'
              : 'Start tugmasini bosib 1 marta ulang — barcha xabarlar Telegramda keladi'}
          </Text>
        </View>
      </View>

      {status?.stats && (
        <View style={[styles.statsBox, { backgroundColor: c.subtle, borderColor: c.borderSubtle }]}>
          <Text style={[styles.statsText, { color: c.textSecondary }]}>
            Ota-onalar: {status.stats.connectedParents}/{status.stats.totalParents} • Xodimlar:{' '}
            {status.stats.connectedStaff}/{status.stats.totalStaff}
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        {!isConnected ? (
          <Button
            title="Telegramni ulash"
            size="sm"
            loading={loading}
            icon={<ExternalLink size={14} color="#FFF" />}
            onPress={handleConnect}
            style={{ flex: 1 }}
          />
        ) : (
          <>
            <Button title="Test xabar" size="sm" variant="outline" loading={loading} onPress={handleTest} style={{ flex: 1 }} />
            <Button
              title="Uzish"
              size="sm"
              variant="secondary"
              icon={<Unlink size={14} color={c.textPrimary} />}
              onPress={handleUnlink}
            />
          </>
        )}
        <Button
          title=""
          size="sm"
          variant="secondary"
          icon={<RefreshCw size={14} color={c.textPrimary} />}
          onPress={loadStatus}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  iconBox: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: typography.sm, fontWeight: '700' },
  sub: { fontSize: typography.xs, marginTop: 2, lineHeight: 17 },
  statsBox: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.sm },
  statsText: { fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
});
