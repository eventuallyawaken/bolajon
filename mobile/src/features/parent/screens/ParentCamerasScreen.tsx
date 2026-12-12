import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { CalendarOff, VideoOff, RefreshCw, Video } from 'lucide-react-native';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { useAuthStore } from '../../../shared/store/useAuthStore';
import { useParentChildren } from '../hooks/useParentQueries';
import { camerasApi } from '../../cameras/api';
import type { ParentCamerasResponse } from '../../cameras/types';
import { MobileBrandHeader } from '../../../shared/ui/MobileBrandHeader';
import { ChildSelectorPill } from '../components/ChildSelectorPill';
import { CameraStreamCard } from '../../cameras/components/CameraStreamCard';
import { LoadingSpinner } from '../../../shared/ui/LoadingSpinner';

export const ParentCamerasScreen: React.FC = () => {
  const c = useThemeColors();
  const { activeChildId, setActiveChildId } = useAuthStore();
  const childrenQ = useParentChildren();
  const childrenList = childrenQ.data || [];
  const selectedChild = childrenList.find((ch) => ch.id === activeChildId) || childrenList[0];

  const [data, setData] = useState<ParentCamerasResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCameras = useCallback(async (childId?: string) => {
    setLoading(true);
    try {
      const res = await camerasApi.getParentCameras(childId);
      setData(res);
    } catch {
      setData({
        status: 'disabled_by_director',
        message: 'Kameralar ma’lumotini yuklab bo‘lmadi',
        camerasEnabled: false,
        hideCamerasOnWeekends: true,
        isWeekend: false,
        cameras: [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!childrenQ.isLoading) {
      void loadCameras(selectedChild?.id);
    }
  }, [selectedChild?.id, childrenQ.isLoading, loadCameras]);

  return (
    <View style={[styles.screen, { backgroundColor: c.canvas }]}>
      <MobileBrandHeader variant="parent" subtitle="JONLI KAMERALAR" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void loadCameras(selectedChild?.id)}
            colors={[c.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.topCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.topTitle, { color: c.textPrimary }]}>Jonli kuzatuv kameralari</Text>
            <Text style={[styles.topSub, { color: c.textSecondary }]} numberOfLines={1}>
              {selectedChild
                ? `${selectedChild.fullName} • ${selectedChild.groupName}`
                : 'Farzandingiz guruhidagi kameralar'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => void loadCameras(selectedChild?.id)}
            style={[styles.refreshBtn, { backgroundColor: c.primarySoft, borderColor: c.primaryBorder }]}
          >
            <RefreshCw size={15} color={c.primaryDark} />
          </TouchableOpacity>
        </View>

        <ChildSelectorPill
          childrenList={childrenList}
          selectedChildId={selectedChild?.id || ''}
          onSelectChild={setActiveChildId}
        />

        {childrenQ.isLoading || loading ? (
          <LoadingSpinner message="Kameralar yuklanmoqda..." />
        ) : data?.status === 'disabled_by_director' ? (
          <View style={[styles.stateCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={[styles.stateIcon, { backgroundColor: c.dangerBg }]}>
              <VideoOff size={28} color={c.dangerText} />
            </View>
            <Text style={[styles.stateTitle, { color: c.textPrimary }]}>
              Kameralar vaqtincha o‘chirilgan
            </Text>
            <Text style={[styles.stateDesc, { color: c.textSecondary }]}>
              {data.message || 'Bog‘cha rahbariyati tomonidan kameralar vaqtincha o‘chirilgan.'}
            </Text>
          </View>
        ) : data?.status === 'weekend' ? (
          <View style={[styles.stateCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={[styles.stateIcon, { backgroundColor: c.warningBg }]}>
              <CalendarOff size={28} color={c.warningText} />
            </View>
            <Text style={[styles.stateTitle, { color: c.textPrimary }]}>
              Bugun dam olish kuni
            </Text>
            <Text style={[styles.stateDesc, { color: c.textSecondary }]}>
              {data.message || 'Bugun dam olish kuni — kameralar ish kunlarida ko‘rsatiladi.'}
            </Text>
          </View>
        ) : !data?.cameras || data.cameras.length === 0 ? (
          <View style={[styles.stateCard, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
            <View style={[styles.stateIcon, { backgroundColor: c.subtle }]}>
              <Video size={28} color={c.textMuted} />
            </View>
            <Text style={[styles.stateTitle, { color: c.textPrimary }]}>Faol kamera topilmadi</Text>
            <Text style={[styles.stateDesc, { color: c.textSecondary }]}>
              Hozircha farzandingiz guruhi uchun faol kamera biriktirilmagan.
            </Text>
          </View>
        ) : (
          data.cameras.map((cam) => <CameraStreamCard key={cam.id} camera={cam} />)
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 12, paddingBottom: 28 },
  topCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  topTitle: { fontSize: 15, fontWeight: '700' },
  topSub: { fontSize: 12, marginTop: 2 },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  stateIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  stateDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
