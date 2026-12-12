import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Plus, Edit2, Trash2, Video, VideoOff, CalendarOff } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import { coreApi } from '../../erp/api/coreApi';
import { useErpGroups } from '../../erp/hooks/useErpQueries';
import { camerasApi } from '../api';
import type { CameraItem } from '../types';
import { CameraStreamCard } from './CameraStreamCard';
import { CameraFormModal } from './CameraFormModal';
import { StatusToggle } from '../../../shared/ui/StatusToggle';
import { Button } from '../../../shared/ui/Button';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';

interface CamerasManagerSectionProps {
  refreshSignal?: number;
}

export const CamerasManagerSection: React.FC<CamerasManagerSectionProps> = ({ refreshSignal = 0 }) => {
  const c = useThemeColors();
  const groupsQ = useErpGroups();
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [camerasEnabled, setCamerasEnabled] = useState(true);
  const [hideOnWeekends, setHideOnWeekends] = useState(true);
  const [isWeekend, setIsWeekend] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingToggle, setSavingToggle] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCam, setEditingCam] = useState<CameraItem | null>(null);

  const loadCameras = useCallback(async () => {
    setLoading(true);
    try {
      const res = await camerasApi.getStaffCameras();
      setCameras(res.cameras || []);
      setCamerasEnabled(Boolean(res.config?.camerasEnabled));
      setHideOnWeekends(Boolean(res.config?.hideCamerasOnWeekends));
      setIsWeekend(Boolean(res.isWeekend));
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCameras();
  }, [loadCameras, refreshSignal]);

  const toggleMaster = async (next: boolean) => {
    setSavingToggle(true);
    try {
      setCamerasEnabled(next);
      await coreApi.updateSettings({ camerasEnabled: next });
    } catch (e) {
      setCamerasEnabled(!next);
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSavingToggle(false);
    }
  };

  const toggleWeekend = async (next: boolean) => {
    setSavingToggle(true);
    try {
      setHideOnWeekends(next);
      await coreApi.updateSettings({ hideCamerasOnWeekends: next });
    } catch (e) {
      setHideOnWeekends(!next);
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSavingToggle(false);
    }
  };

  const handleDelete = (cam: CameraItem) => {
    Alert.alert('Kamerani o‘chirish', `${cam.name} ni o‘chirasizmi?`, [
      { text: 'Bekor', style: 'cancel' },
      {
        text: 'O‘chirish',
        style: 'destructive',
        onPress: async () => {
          try {
            await camerasApi.deleteCamera(cam.id);
            void loadCameras();
          } catch (e) {
            Alert.alert('Xatolik', extractApiError(e));
          }
        },
      },
    ]);
  };

  return (
    <View>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
        <View style={styles.headRow}>
          <View style={[styles.iconBox, { backgroundColor: camerasEnabled ? c.primarySoft : c.dangerBg }]}>
            {camerasEnabled ? <Video size={18} color={c.primary} /> : <VideoOff size={18} color={c.danger} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.textPrimary }]}>Ota-ona kamera ruxsatlari</Text>
            <Text style={[styles.sub, { color: c.textSecondary }]}>
              Ota-onalar ilovasida kameralar ko‘rinishini boshqarish
            </Text>
          </View>
        </View>

        <View style={[styles.toggleRow, { borderBottomColor: c.borderSubtle }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.toggleTitle, { color: c.textPrimary }]}>Kameralarni yoqish (Ota-ona uchun)</Text>
            <Text style={[styles.toggleSub, { color: c.textMuted }]}>
              O‘chirilsa, barcha ota-onalarda vaqtincha yopiq ko‘rinadi
            </Text>
          </View>
          <StatusToggle checked={camerasEnabled} disabled={savingToggle} onToggle={toggleMaster} />
        </View>

        <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.toggleTitle, { color: c.textPrimary }]}>Shanba–Yakshanba dam olish kunlari yopish</Text>
            <Text style={[styles.toggleSub, { color: c.textMuted }]}>
              Dam olish kunlari faqat ota-onalar uchun yopiladi
            </Text>
          </View>
          <StatusToggle checked={hideOnWeekends} disabled={savingToggle} onToggle={toggleWeekend} />
        </View>

        {isWeekend && hideOnWeekends ? (
          <View style={[styles.weekendBanner, { backgroundColor: c.warningBg, borderColor: c.warning }]}>
            <CalendarOff size={15} color={c.warningText} />
            <Text style={[styles.weekendText, { color: c.warningText }]}>
              Bugun dam olish kuni — ota-onalarda kameralar o‘rnida dam olish kuni xabari chiqadi.
            </Text>
          </View>
        ) : null}
      </View>

      <Button
        title="Yangi kamera qo‘shish"
        icon={<Plus size={16} color="#FFFFFF" />}
        onPress={() => {
          setEditingCam(null);
          setFormOpen(true);
        }}
        style={{ marginBottom: 14 }}
      />

      {loading ? (
        <LoadingSpinner message="Kameralar yuklanmoqda..." />
      ) : cameras.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <VideoOff size={28} color={c.textMuted} />
          <Text style={[styles.emptyTitle, { color: c.textPrimary }]}>Kameralar qo‘shilmagan</Text>
          <Text style={[styles.emptySub, { color: c.textMuted }]}>
            Yuqoridagi tugma orqali HLS/MP4/MediaMTX kamera oqimini qo‘shing.
          </Text>
        </View>
      ) : (
        cameras.map((cam) => (
          <CameraStreamCard
            key={cam.id}
            camera={cam}
            headerActions={
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => {
                    setEditingCam(cam);
                    setFormOpen(true);
                  }}
                  style={[styles.actBtn, { backgroundColor: c.subtle }]}
                >
                  <Edit2 size={15} color={c.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(cam)}
                  style={[styles.actBtn, { backgroundColor: c.dangerBg }]}
                >
                  <Trash2 size={15} color={c.dangerText} />
                </TouchableOpacity>
              </View>
            }
          />
        ))
      )}

      <CameraFormModal
        visible={formOpen}
        editing={editingCam}
        groups={groupsQ.data || []}
        onSaved={() => void loadCameras()}
        onClose={() => setFormOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 14 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: typography.base, fontWeight: '700' },
  sub: { fontSize: 11.5, marginTop: 1 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  toggleTitle: { fontSize: 13, fontWeight: '700' },
  toggleSub: { fontSize: 11, marginTop: 2 },
  weekendBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.md, borderWidth: 1, marginTop: 8 },
  weekendText: { flex: 1, fontSize: 11.5, fontWeight: '600' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 28, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: 6 },
  actBtn: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
