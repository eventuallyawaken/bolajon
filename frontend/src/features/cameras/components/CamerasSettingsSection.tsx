import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Trash2, Video, VideoOff, Edit2, Columns2, Square } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import { settingsApi } from '@/features/settings/api';
import { camerasApi } from '../api';
import type { CameraItem, CameraStreamType } from '../types';
import { CameraStreamPlayer } from './CameraStreamPlayer';

interface CamerasSettingsSectionProps {
  camerasEnabled: boolean;
  hideCamerasOnWeekends: boolean;
  onConfigChange: (patch: { camerasEnabled?: boolean; hideCamerasOnWeekends?: boolean }) => void;
}

const EMPTY_FORM: {
  name: string;
  location: string;
  streamUrl: string;
  streamType: CameraStreamType;
  groupId: string;
  isActive: boolean;
} = {
  name: '',
  location: '',
  streamUrl: '',
  streamType: 'hls',
  groupId: '',
  isActive: true,
};

export const CamerasSettingsSection: React.FC<CamerasSettingsSectionProps> = ({
  camerasEnabled,
  hideCamerasOnWeekends,
  onConfigChange,
}) => {
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [isWeekend, setIsWeekend] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingToggle, setSavingToggle] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [gridCols, setGridCols] = useState<1 | 2>(2);

  const loadData = async () => {
    setLoading(true);
    try {
      const [camData, grpList] = await Promise.all([
        camerasApi.getStaffCameras(),
        groupsApi.getGroups().catch(() => []),
      ]);
      setCameras(camData.cameras || []);
      setIsWeekend(Boolean(camData.isWeekend));
      setGroups(grpList);
    } catch {
      toast.error('Kameralar ro‘yxatini yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleToggleMaster = async () => {
    const nextVal = !camerasEnabled;
    setSavingToggle(true);
    try {
      await settingsApi.updateSettings({ camerasEnabled: nextVal });
      onConfigChange({ camerasEnabled: nextVal });
      toast.success(
        nextVal
          ? 'Ota-onalar uchun kameralar yoqildi'
          : 'Ota-onalar uchun kameralar vaqtincha o‘chirildi'
      );
    } catch {
      toast.error('Sozlamani saqlashda xatolik');
    } finally {
      setSavingToggle(false);
    }
  };

  const handleToggleWeekendRule = async () => {
    const nextVal = !hideCamerasOnWeekends;
    setSavingToggle(true);
    try {
      await settingsApi.updateSettings({ hideCamerasOnWeekends: nextVal });
      onConfigChange({ hideCamerasOnWeekends: nextVal });
      toast.success(
        nextVal
          ? 'Shanba–Yakshanba dam olish kunlari ota-onalarga kameralar yopiladi'
          : 'Dam olish kunlari ham ota-onalarga ko‘rsatish yoqildi'
      );
    } catch {
      toast.error('Sozlamani saqlashda xatolik');
    } finally {
      setSavingToggle(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const handleOpenEdit = (cam: CameraItem) => {
    setEditingId(cam.id);
    setForm({
      name: cam.name,
      location: cam.location || '',
      streamUrl: cam.streamUrl,
      streamType: cam.streamType || 'hls',
      groupId: cam.groupId || '',
      isActive: cam.isActive !== false,
    });
    setShowForm(true);
  };

  const handleSubmitCamera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.streamUrl.trim()) {
      toast.warning('Kamera nomi va oqim (Stream URL) manzilini kiriting');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        location: form.location.trim(),
        streamUrl: form.streamUrl.trim(),
        streamType: form.streamType,
        groupId: form.groupId ? form.groupId : null,
        isActive: form.isActive,
      };
      if (editingId) {
        const updated = await camerasApi.updateCamera(editingId, payload);
        setCameras((prev) => prev.map((c) => (c.id === editingId ? updated : c)));
        toast.success('Kamera yangilandi');
      } else {
        const created = await camerasApi.createCamera(payload);
        setCameras((prev) => [...prev, created]);
        toast.success('Yangi kamera qo‘shildi');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Kamerani saqlashda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCameraActive = async (cam: CameraItem) => {
    const nextActive = !(cam.isActive !== false);
    try {
      const updated = await camerasApi.updateCamera(cam.id, { isActive: nextActive });
      setCameras((prev) => prev.map((c) => (c.id === cam.id ? updated : c)));
      toast.info(nextActive ? `${cam.name} faollashtirildi` : `${cam.name} pauzaga qo‘yildi`);
    } catch {
      toast.error('Kamera holatini o‘zgartirib bo‘lmadi');
    }
  };

  const handleDeleteCamera = async (cam: CameraItem) => {
    if (!window.confirm(`"${cam.name}" kamerasini o‘chirishni tasdiqlaysizmi?`)) return;
    try {
      await camerasApi.deleteCamera(cam.id);
      setCameras((prev) => prev.filter((c) => c.id !== cam.id));
      toast.warn(`"${cam.name}" o‘chirildi`);
    } catch {
      toast.error('Kamerani o‘chirishda xatolik');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Header + Controls */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              📹 Kameralar boshqaruvi va Jonli Player
            </h3>
            <p className="text-muted" style={{ fontSize: 12.5, margin: '4px 0 0 0' }}>
              Kamera qo‘shing, guruhga biriktiring va ota-onalar ko‘rishini yoqib-o‘chiring.
              {isWeekend && hideCamerasOnWeekends
                ? ' Bugun dam olish kuni: ota-onalarga yopiq, siz esa pastda ko‘ra olasiz.'
                : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant={showForm ? 'outline' : 'primary'}
              size="sm"
              onClick={() => (showForm ? setShowForm(false) : handleOpenAdd())}
            >
              <Plus size={15} /> {showForm ? 'Formani yopish' : 'Kamera qo‘shish'}
            </Button>
          </div>
        </div>

        {/* Dynamic Director Toggles */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: 12,
          }}
        >
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              border: `1.5px solid ${camerasEnabled ? 'var(--brand-primary)' : 'var(--border-light)'}`,
              background: camerasEnabled ? 'var(--brand-soft)' : 'var(--bg-canvas)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                Ota-onalar uchun kameralar (ON / OFF)
              </div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                O‘chirilsa ota-ona kabinetida kameralar vaqtincha yopiladi
              </div>
            </div>
            <button
              type="button"
              role="switch"
              disabled={savingToggle}
              aria-checked={camerasEnabled}
              onClick={handleToggleMaster}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                border: 'none',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                flexShrink: 0,
                background: camerasEnabled ? 'var(--brand-primary)' : '#cbd5e1',
                color: camerasEnabled ? '#ffffff' : '#334155',
              }}
            >
              {camerasEnabled ? 'YOQILGAN' : 'O‘CHIRILGAN'}
            </button>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              border: '1px solid var(--border-light)',
              background: 'var(--bg-canvas)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                Shanba–Yakshanba kunlari ota-onada yopish
              </div>
              <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                Default holatda dam olish kunlari &ldquo;Bugun dam olish kuni&rdquo; yozuvi chiqadi
              </div>
            </div>
            <button
              type="button"
              role="switch"
              disabled={savingToggle}
              aria-checked={hideCamerasOnWeekends}
              onClick={handleToggleWeekendRule}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                border: 'none',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                flexShrink: 0,
                background: hideCamerasOnWeekends ? 'var(--brand-primary)' : '#cbd5e1',
                color: hideCamerasOnWeekends ? '#ffffff' : '#334155',
              }}
            >
              {hideCamerasOnWeekends ? 'YOQILGAN' : 'O‘CHIRILGAN'}
            </button>
          </div>
        </div>

        {/* Add / Edit Camera Form */}
        {showForm && (
          <form
            onSubmit={handleSubmitCamera}
            style={{
              padding: 16,
              borderRadius: 12,
              border: '1px solid var(--border-light)',
              background: 'var(--bg-canvas)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
              {editingId ? 'Kamerani tahrirlash' : 'Yangi kamera ulash'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                  Kamera nomi *
                </label>
                <input
                  type="text"
                  className="branch-select"
                  style={{ width: '100%', height: 38 }}
                  placeholder="Masalan: Kichkintoylar xonasi"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                  Joylashuvi (xona / hudud)
                </label>
                <input
                  type="text"
                  className="branch-select"
                  style={{ width: '100%', height: 38 }}
                  placeholder="Masalan: 1-qavat, 101-xona"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                  Guruhga biriktirish
                </label>
                <select
                  className="branch-select"
                  style={{ width: '100%', height: 38 }}
                  value={form.groupId}
                  onChange={(e) => setForm({ ...form, groupId: e.target.value })}
                >
                  <option value="">Barcha guruhlar (Umumiy kamera)</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                  Oqim turi (Stream format)
                </label>
                <select
                  className="branch-select"
                  style={{ width: '100%', height: 38 }}
                  value={form.streamType}
                  onChange={(e) => setForm({ ...form, streamType: e.target.value as CameraStreamType })}
                >
                  <option value="hls">HLS (.m3u8) — Tavsiya etilgan</option>
                  <option value="mjpeg">MJPEG / HTTP rasm oqimi</option>
                  <option value="iframe">Iframe / Cloud Player / go2rtc</option>
                  <option value="video">Video (MP4 / WebM)</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                Kamera oqimi manzili (Stream URL) *
              </label>
              <input
                type="text"
                className="branch-select"
                style={{ width: '100%', height: 38 }}
                placeholder="https://example.uz/live/cam1/index.m3u8"
                value={form.streamUrl}
                onChange={(e) => setForm({ ...form, streamUrl: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Kamera faol (ijro etilsin)
              </label>

              <div style={{ display: 'flex', gap: 8 }}>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>
                  Bekor qilish
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Saqlanmoqda...' : editingId ? 'Yangilash' : 'Kamerani qo‘shish'}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Saved Cameras List */}
        {loading ? (
          <div className="text-muted" style={{ fontSize: 13 }}>Kameralar yuklanmoqda...</div>
        ) : cameras.length === 0 ? (
          <div
            style={{
              padding: 24,
              borderRadius: 12,
              border: '1px dashed var(--border-light)',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 13.5,
            }}
          >
            Hozircha kamera qo‘shilmagan. Yuqoridagi &ldquo;+ Kamera qo‘shish&rdquo; tugmasi orqali birinchi kamerani ulang.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {cameras.map((cam) => (
              <div
                key={cam.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--border-light)',
                  background: 'var(--bg-canvas)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{cam.name}</strong>
                    <Badge variant={cam.isActive !== false ? 'success' : 'default'}>
                      {cam.isActive !== false ? 'Faol' : 'O‘chirilgan'}
                    </Badge>
                    <Badge variant="info">{cam.groupName || 'Umumiy'}</Badge>
                    <Badge variant="default">{cam.streamType.toUpperCase()}</Badge>
                  </div>
                  <div className="text-muted" style={{ fontSize: 12, marginTop: 3, wordBreak: 'break-all' }}>
                    {cam.location ? `${cam.location} • ` : ''}{cam.streamUrl}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleCameraActive(cam)}
                    title={cam.isActive !== false ? 'Kamerani o‘chirish' : 'Kamerani yoqish'}
                  >
                    {cam.isActive !== false ? <VideoOff size={14} /> : <Video size={14} />}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenEdit(cam)}
                    title="Tahrirlash"
                  >
                    <Edit2 size={14} />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteCamera(cam)}
                    title="O‘chirish"
                  >
                    <Trash2 size={14} color="var(--danger-text)" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Below Settings: Live Camera Player Grid */}
      {cameras.length > 0 && (
        <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                📺 Jonli Kamera Player ({cameras.filter((c) => c.isActive !== false).length} faol)
              </h4>
              <span className="text-muted" style={{ fontSize: 12 }}>
                Play/Pauza, ovoz, snapshot rasm, qayta ulanish va to‘liq ekran boshqaruvi
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <Button
                type="button"
                size="sm"
                variant={gridCols === 2 ? 'primary' : 'outline'}
                onClick={() => setGridCols(2)}
              >
                <Columns2 size={14} /> 2 ustun
              </Button>
              <Button
                type="button"
                size="sm"
                variant={gridCols === 1 ? 'primary' : 'outline'}
                onClick={() => setGridCols(1)}
              >
                <Square size={14} /> 1 ustun
              </Button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                gridCols === 1 ? '1fr' : 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
              gap: 16,
            }}
          >
            {cameras.map((cam) =>
              cam.isActive !== false ? (
                <CameraStreamPlayer key={cam.id} camera={cam} />
              ) : (
                <div
                  key={cam.id}
                  style={{
                    borderRadius: 14,
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-canvas)',
                    padding: 28,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    aspectRatio: '16 / 9',
                    textAlign: 'center',
                  }}
                >
                  <VideoOff size={28} color="var(--text-muted)" />
                  <strong style={{ color: 'var(--text-primary)', fontSize: 14 }}>{cam.name}</strong>
                  <span className="text-muted" style={{ fontSize: 12 }}>
                    Ushbu kamera vaqtincha o‘chirilgan
                  </span>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
