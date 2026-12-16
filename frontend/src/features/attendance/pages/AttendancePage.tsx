import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import type { AttendanceRecord, HealthStatus, StaffPickupRecord } from '../types';
import { attendanceApi } from '../api';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import { AttendanceSummaryStrip } from '../components/AttendanceSummaryStrip';
import { AttendanceTable } from '../components/AttendanceTable';
import { Button } from '@/shared/ui/Button';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useBranchSync } from '@/shared/hooks/useBranchSync';
import { useT } from '@/shared/i18n';

export const AttendancePage: React.FC = () => {
  const { t } = useT();
  const branchSync = useBranchSync();
  const user = useAuthStore((s) => s.user);
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [pickups, setPickups] = useState<StaffPickupRecord[]>([]);
  const [confirmingPickupId, setConfirmingPickupId] = useState<string | null>(null);
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isLoading, setIsLoading] = useState(true);
  const [isRecordsLoading, setIsRecordsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    groupsApi
      .getGroups()
      .then((list) => {
        if (!active) return;
        setGroups(list);
        setSelectedGroupId((prev) =>
          prev === 'all' || (prev && list.some((g) => g.id === prev)) ? prev : 'all'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branchSync]);

  const loadAttendance = useCallback(async (groupId: string, date: string) => {
    if (!groupId) {
      setRecords([]);
      return;
    }
    setIsRecordsLoading(true);
    try {
      const [list, pickupList] = await Promise.all([
        attendanceApi.getAttendanceRecords(groupId, date),
        attendanceApi.getPickups(date, groupId).catch(() => []),
      ]);
      setRecords(list);
      setPickups(pickupList);
    } catch {
      toast.error('Davomat ma’lumotlarini yuklashda xatolik yuz berdi');
      setRecords([]);
    } finally {
      setIsRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      void loadAttendance(selectedGroupId, attendanceDate);
    }
  }, [selectedGroupId, attendanceDate, branchSync, loadAttendance]);

  const selectedGroupObj = useMemo(
    () => groups.find((g) => g.id === selectedGroupId),
    [groups, selectedGroupId]
  );

  const totalAllChildren = useMemo(
    () => groups.reduce((acc, g) => acc + (g.currentCount || 0), 0),
    [groups]
  );

  const summary = useMemo(() => {
    const total = records.length;
    const present = records.filter((r) => r.isPresent).length;
    const absent = total - present;
    const healthChecked = records.filter((r) => r.temperature > 0).length;
    return { total, present, absent, healthChecked };
  }, [records]);

  const handleTogglePresence = (id: string, isPresent: boolean) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (isPresent) return { ...r, isPresent: true, status: 'present' };
        const autoExcused = r.healthStatus !== 'healthy' || r.status === 'excused';
        return { ...r, isPresent: false, status: autoExcused ? 'excused' : 'absent' };
      })
    );
  };

  const handleUpdateStatus = (
    id: string,
    status: 'present' | 'absent' | 'late' | 'excused'
  ) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const handleUpdateTemperature = (id: string, temp: number) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, temperature: temp } : r)));
  };

  const handleUpdateHealthStatus = (id: string, healthStatus: HealthStatus) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, healthStatus } : r)));
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, notes } : r)));
  };

  const handleMarkAllPresent = async () => {
    if (!selectedGroupId) return;
    try {
      const updated = await attendanceApi.markAllPresent(selectedGroupId, attendanceDate);
      setRecords(updated);
      toast.success('Barcha bolalar "Keldi" deb belgilandi.');
    } catch {
      toast.error('Barchasini belgilashda xatolik yuz berdi');
    }
  };

  const handleSaveAttendance = async () => {
    if (!selectedGroupId) return;
    try {
      setIsSaving(true);
      const res = await attendanceApi.saveAttendance(selectedGroupId, attendanceDate, records);
      toast.success(
        res.message ||
          `"${selectedGroupObj?.name || 'Guruh'}" bo‘yicha davomat saqlandi (${res.presentCount} ta bola)!`
      );
      await loadAttendance(selectedGroupId, attendanceDate);
    } catch {
      toast.error('Davomatni saqlashda xatolik yuz berdi');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendSms = async () => {
    if (!selectedGroupId) return;
    try {
      const res = await attendanceApi.sendSmsAlerts(selectedGroupId, attendanceDate);
      if (res.sentCount > 0) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    } catch {
      toast.error('Ota-onalarga bildirishnoma yuborishda xatolik yuz berdi');
    }
  };

  const handleConfirmPickup = async (pickup: StaffPickupRecord) => {
    try {
      setConfirmingPickupId(pickup.id);
      const res = await attendanceApi.confirmPickup(pickup.id);
      setPickups((prev) =>
        prev.map((p) =>
          p.id === pickup.id
            ? { ...p, status: 'picked_up', confirmedByName: res.confirmedByName, pickedUpAt: res.pickedUpAt }
            : p
        )
      );
      toast.success(`"${pickup.childName}" ${pickup.personName}ga topshirildi (Ota-onaga xabar yuborildi)!`);
    } catch {
      toast.error('Topshirishni tasdiqlashda xatolik yuz berdi');
    } finally {
      setConfirmingPickupId(null);
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="text-muted">{t('attendance.loading')}</div>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <p className="text-muted" style={{ margin: 0 }}>
          {t('attendance.noGroups')}
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Controls header */}
      <div className="attendance-controls">
        <div className="attendance-filters">
          <select
            className="branch-select"
            style={{ width: 'auto', minWidth: 'min(100%, 240px)' }}
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
          >
            <option value="all">
              Barcha guruhlar ({totalAllChildren} ta bola)
            </option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.ageRange}) — {g.currentCount} bola
              </option>
            ))}
          </select>

          <input
            type="date"
            className="attendance-date-input"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAllPresent}
            disabled={records.length === 0}
          >
            {t('attendance.markAll')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSendSms}
            disabled={records.length === 0}
          >
            {t('attendance.sendSms')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveAttendance}
            disabled={isSaving || records.length === 0}
          >
            {isSaving ? t('common.loading') : t('attendance.save')}
          </Button>
        </div>
      </div>

      {/* Notice Banner */}
      <div className="att-notice-banner">
        <div className="att-notice-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>
            <strong>Ertalabki tibbiy nazorat va Ombor integratsiyasi:</strong> Harorati 37.2°C dan yuqori bolalar ota-onaga va hamshiraga xabar qilinadi. Davomat saqlanganda kelgan bolalar soniga qarab kunlik taomnoma ombordan avtomatik ayriladi.
          </span>
        </div>
        <span className="text-muted" style={{ fontSize: 11.5, fontWeight: 600 }}>
          {user?.fullName || t('role.teacher')}
        </span>
      </div>

      {/* Summary Strip */}
      <AttendanceSummaryStrip summary={summary} />

      {/* Today's Pickup Authorizations */}
      {pickups.length > 0 && (
        <div
          className="card"
          style={{
            padding: 16,
            border: '1.5px solid #bae6fd',
            background: 'rgba(14, 165, 233, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>
              🚗 {t('pickup.teacherPanelTitle')} ({pickups.length})
            </strong>
            <span className="text-muted" style={{ fontSize: 12 }}>
              {t('pickup.teacherPanelHint')}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 10 }}>
            {pickups.map((p) => {
              const isDone = p.status === 'picked_up';
              return (
                <div
                  key={p.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--bg-surface)',
                    border: `1px solid ${isDone ? '#bbf7d0' : 'var(--border-light)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {p.photoUrl ? (
                      <img
                        src={p.photoUrl}
                        alt={p.personName}
                        style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 8,
                          background: 'var(--brand-soft)',
                          color: 'var(--brand-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 18,
                          flexShrink: 0,
                        }}
                      >
                        🚗
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>
                        {p.childName}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {p.personName} ({p.relation}) • <span className="tabular-nums">{p.phone}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {p.expectedTime && <span>🕒 {p.expectedTime}</span>}
                    {p.passportInfo && <span>🪪 {p.passportInfo}</span>}
                    {p.notes && <span>📝 {p.notes}</span>}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    {isDone ? (
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>
                        ✅ {t('pickup.statusPickedUp')} {p.pickedUpAt ? `(${p.pickedUpAt.slice(11, 16)})` : ''}
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={confirmingPickupId === p.id}
                        onClick={() => void handleConfirmPickup(p)}
                      >
                        {confirmingPickupId === p.id ? t('common.loading') : `✅ ${t('pickup.confirmHandoverBtn')}`}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Attendance Table */}
      {isRecordsLoading ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="text-muted">{t('attendance.loading')}</div>
        </div>
      ) : records.length === 0 ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="text-muted">Ushbu guruhda hozircha tarbiyalanuvchilar yo‘q.</div>
        </div>
      ) : (
        <AttendanceTable
          records={records}
          onTogglePresence={handleTogglePresence}
          onUpdateStatus={handleUpdateStatus}
          onUpdateTemperature={handleUpdateTemperature}
          onUpdateHealthStatus={handleUpdateHealthStatus}
          onUpdateNotes={handleUpdateNotes}
        />
      )}
    </div>
  );
};

export default AttendancePage;
