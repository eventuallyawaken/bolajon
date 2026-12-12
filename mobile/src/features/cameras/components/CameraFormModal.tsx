import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import { extractApiError } from '../../../shared/api/http';
import type { ErpGroup } from '../../erp/types';
import { camerasApi } from '../api';
import type { CameraItem, CameraStreamType } from '../types';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';
import { StatusToggle } from '../../../shared/ui/StatusToggle';

interface CameraFormModalProps {
  visible: boolean;
  editing: CameraItem | null;
  groups: ErpGroup[];
  onSaved: () => void;
  onClose: () => void;
}

const STREAM_TYPES: { id: CameraStreamType; label: string }[] = [
  { id: 'hls', label: 'HLS (.m3u8)' },
  { id: 'video', label: 'MP4 Video' },
  { id: 'mjpeg', label: 'MJPEG' },
  { id: 'iframe', label: 'Iframe' },
];

export const CameraFormModal: React.FC<CameraFormModalProps> = ({
  visible,
  editing,
  groups,
  onSaved,
  onClose,
}) => {
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [streamType, setStreamType] = useState<CameraStreamType>('hls');
  const [groupId, setGroupId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(editing?.name || '');
      setLocation(editing?.location || '');
      setStreamUrl(editing?.streamUrl || '');
      setStreamType(editing?.streamType || 'hls');
      setGroupId(editing?.groupId || '');
      setIsActive(editing?.isActive !== false);
    }
  }, [visible, editing]);

  const handleSave = async () => {
    if (!name.trim() || !streamUrl.trim()) {
      Alert.alert('Diqqat', 'Kamera nomi va oqim manzili (URL) majburiy');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        location: location.trim(),
        streamUrl: streamUrl.trim(),
        streamType,
        groupId: groupId || null,
        isActive,
      };
      if (editing) await camerasApi.updateCamera(editing.id, payload);
      else await camerasApi.createCamera(payload);
      onSaved();
      onClose();
    } catch (e) {
      Alert.alert('Xatolik', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
          <View style={styles.head}>
            <Text style={[styles.title, { color: c.textPrimary }]}>
              {editing ? 'Kamerani tahrirlash' : 'Yangi kamera qo‘shish'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={c.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Input
              label="Kamera nomi *"
              value={name}
              onChangeText={setName}
              placeholder="Masalan: 1-guruh xonasi"
            />
            <Input
              label="Joylashuv (ixtiyoriy)"
              value={location}
              onChangeText={setLocation}
              placeholder="Masalan: 1-qavat, asosiy bino"
            />
            <Input
              label="Oqim havolasi (Stream URL) *"
              value={streamUrl}
              onChangeText={setStreamUrl}
              placeholder="https://stream.77.216.221.179.sslip.io/cam1/index.m3u8"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={[styles.label, { color: c.textSecondary }]}>Oqim turi</Text>
            <View style={styles.chipRow}>
              {STREAM_TYPES.map((st) => {
                const active = streamType === st.id;
                return (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => setStreamType(st.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? c.primarySoft : c.subtle,
                        borderColor: active ? c.primary : c.borderLight,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? c.primaryDark : c.textSecondary }}>
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: c.textSecondary }]}>Ko‘rish guruhi</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity
                onPress={() => setGroupId('')}
                style={[
                  styles.chip,
                  {
                    backgroundColor: groupId === '' ? c.primarySoft : c.subtle,
                    borderColor: groupId === '' ? c.primary : c.borderLight,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: groupId === '' ? c.primaryDark : c.textSecondary }}>
                  Barcha guruhlar
                </Text>
              </TouchableOpacity>
              {groups.map((g) => {
                const active = groupId === g.id;
                return (
                  <TouchableOpacity
                    key={g.id}
                    onPress={() => setGroupId(g.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? c.primarySoft : c.subtle,
                        borderColor: active ? c.primary : c.borderLight,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? c.primaryDark : c.textSecondary }}>
                      {g.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.switchRow, { borderColor: c.borderSubtle }]}>
              <Text style={[styles.switchLabel, { color: c.textPrimary }]}>Kamera faol</Text>
              <StatusToggle checked={isActive} onToggle={setIsActive} />
            </View>

            <Button
              title={editing ? 'Saqlash' : 'Kamera qo‘shish'}
              loading={saving}
              onPress={handleSave}
              style={{ marginTop: 8 }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: spacing.lg, maxHeight: '90%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: typography.lg, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, marginBottom: 8 },
  switchLabel: { fontSize: 13.5, fontWeight: '700' },
});
