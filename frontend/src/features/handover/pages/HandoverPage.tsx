import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import { useBranchSync } from '@/shared/hooks/useBranchSync';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { Button } from '@/shared/ui/Button';
import { handoverApi } from '../api';
import type { HandoverChildItem, HandoverRowState } from '../types';
import { HandoverTable } from '../components/HandoverTable';
import { HandoverCaptureModal } from '../components/HandoverCaptureModal';

function mapQueueItemToRow(item: HandoverChildItem): HandoverRowState {
  const activeNotice = item.pendingNotices[0];
  const doneWithPhoto = item.completedHandovers.find((h) => Boolean(h.handoverPhotoUrl));
  const latestDone = doneWithPhoto || item.completedHandovers[0];
  const refNotice = activeNotice || item.completedHandovers.find((h) => h.hasParentNotice);
  const currentRecord = doneWithPhoto || activeNotice || latestDone;

  return {
    childId: item.childId,
    childName: item.childName,
    initials: item.initials,
    groupName: item.groupName,
    primaryParentName: item.primaryParentName,
    primaryParentPhone: item.primaryParentPhone,
    isPresentToday: item.isPresentToday,
    morningNote: item.morningNote,
    pickupId: currentRecord?.id,
    hasParentNotice: Boolean(refNotice?.hasParentNotice),
    noticePersonName: refNotice?.personName || item.primaryParentName,
    noticeRelation: refNotice?.relation || 'Ota-onasi',
    noticePhone: refNotice?.phone || item.primaryParentPhone,
    noticePassportInfo: refNotice?.passportInfo || '',
    noticeExpectedTime: refNotice?.expectedTime || '',
    noticeParentNotes: refNotice?.parentNotes || '',
    noticeParentPhotoUrl: refNotice?.parentPhotoUrl || '',
    isPickedUp: item.handoverStatus === 'picked_up' || Boolean(latestDone && !activeNotice),
    handoverPhotoUrl: latestDone?.handoverPhotoUrl || '',
    handoverNotes: latestDone?.handoverNotes || activeNotice?.handoverNotes || '',
    confirmedByName: latestDone?.confirmedByName || '',
    pickedUpAt: latestDone?.pickedUpAt,
  };
}

export const HandoverPage: React.FC = () => {
  const branchSync = useBranchSync();
  const user = useAuthStore((s) => s.user);
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [searchTerm, setSearchTerm] = useState('');
  const [rows, setRows] = useState<HandoverRowState[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [cameraRow, setCameraRow] = useState<HandoverRowState | null>(null);

  useEffect(() => {
    let active = true;
    groupsApi.getGroups().then((list) => {
      if (!active) return;
      setGroups(list);
      setSelectedGroupId((prev) =>
        prev === 'all' || list.some((g) => g.id === prev) ? prev : 'all'
      );
    });
    return () => {
      active = false;
    };
  }, [branchSync]);

  const loadQueue = useCallback(async (groupId: string, date: string) => {
    setIsLoading(true);
    try {
      const list = await handoverApi.getQueue(groupId, date);
      setRows(list.map(mapQueueItemToRow));
    } catch {
      toast.error('Bolani topshirish ma’lumotlarini yuklashda xatolik');
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue(selectedGroupId, selectedDate);
  }, [selectedGroupId, selectedDate, branchSync, loadQueue]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.childName.toLowerCase().includes(q) ||
        r.primaryParentName.toLowerCase().includes(q) ||
        r.noticePersonName.toLowerCase().includes(q) ||
        r.groupName.toLowerCase().includes(q)
    );
  }, [rows, searchTerm]);

  const summary = useMemo(() => {
    const total = rows.length;
    const noticeCount = rows.filter((r) => r.hasParentNotice).length;
    const pickedUp = rows.filter((r) => r.isPickedUp).length;
    const waiting = total - pickedUp;
    return { total, noticeCount, pickedUp, waiting };
  }, [rows]);

  const handleTogglePickedUp = (childId: string, isPickedUp: boolean) => {
    setRows((prev) =>
      prev.map((r) => (r.childId === childId ? { ...r, isPickedUp } : r))
    );
  };

  const handleUpdateNotes = (childId: string, notes: string) => {
    setRows((prev) =>
      prev.map((r) => (r.childId === childId ? { ...r, handoverNotes: notes } : r))
    );
  };

  const handleMarkAllPickedUp = () => {
    setRows((prev) => prev.map((r) => ({ ...r, isPickedUp: true })));
    toast.info('Barcha bolalar "Topshirildi" belgilandi. Saqlash tugmasini bosing.');
  };

  const handleSaveAll = async () => {
    if (rows.length === 0) return;
    try {
      setIsSaving(true);
      const res = await handoverApi.saveBatch(
        selectedDate,
        rows.map((r) => ({
          childId: r.childId,
          pickupId: r.pickupId,
          isPickedUp: r.isPickedUp,
          personName: r.hasParentNotice ? r.noticePersonName : r.primaryParentName,
          relation: r.hasParentNotice ? r.noticeRelation : 'Ota-onasi',
          phone: r.hasParentNotice ? r.noticePhone : r.primaryParentPhone,
          handoverNotes: r.handoverNotes,
          handoverPhotoUrl: r.handoverPhotoUrl || undefined,
        }))
      );
      toast.success(res.message);
      await loadQueue(selectedGroupId, selectedDate);
    } catch {
      toast.error('Topshirish ma’lumotlarini saqlashda xatolik yuz berdi');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePhoto = async (payload: {
    childId: string;
    pickupId?: string;
    personName: string;
    relation: string;
    phone: string;
    handoverPhotoUrl: string;
    handoverNotes: string;
  }) => {
    if (payload.pickupId && (cameraRow?.isPickedUp || payload.handoverPhotoUrl === '')) {
      await handoverApi.updateNote(payload.pickupId, {
        handoverNotes: payload.handoverNotes,
        handoverPhotoUrl: payload.handoverPhotoUrl,
      });
    } else {
      await handoverApi.completeHandover({
        childId: payload.childId,
        pickupId: payload.pickupId,
        date: selectedDate,
        personName: payload.personName,
        relation: payload.relation,
        phone: payload.phone,
        handoverPhotoUrl: payload.handoverPhotoUrl || undefined,
        handoverNotes: payload.handoverNotes || undefined,
      });
    }
    setRows((prev) =>
      prev.map((r) =>
        r.childId === payload.childId
          ? {
              ...r,
              handoverPhotoUrl: payload.handoverPhotoUrl,
              handoverNotes: payload.handoverNotes,
              isPickedUp: payload.handoverPhotoUrl ? true : r.isPickedUp,
            }
          : r
      )
    );
    toast.success(
      payload.handoverPhotoUrl ? 'Topshirish rasmi saqlandi!' : 'Topshirish rasmi olib tashlandi!'
    );
    await loadQueue(selectedGroupId, selectedDate);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Controls Header (matches AttendancePage) */}
      <div className="attendance-controls">
        <div className="attendance-filters" style={{ flexWrap: 'wrap' }}>
          <select
            className="branch-select"
            style={{ width: 'auto', minWidth: 'min(100%, 240px)' }}
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
          >
            <option value="all">Barcha guruhlar ({rows.length} ta bola)</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.ageRange}) — {g.currentCount} bola
              </option>
            ))}
          </select>

          <input
            type="date"
            className="attendance-date-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />

          <input
            type="search"
            className="form-input"
            style={{ width: 'min(100%, 230px)', padding: '7px 12px' }}
            placeholder="Bola yoki olib ketuvchi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAllPickedUp}
            disabled={rows.length === 0}
          >
            Barchasini «Topshirildi» belgilash
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleSaveAll()}
            disabled={isSaving || rows.length === 0}
          >
            {isSaving ? 'Saqlanmoqda...' : 'Topshirishni saqlash'}
          </Button>
        </div>
      </div>

      {/* Notice Banner (matches AttendancePage) */}
      <div className="att-notice-banner">
        <div className="att-notice-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>
            <strong>Bolani topshirish nazorati:</strong> Ota-ona yuborgan olib ketish eslatmalarini solishtiring, kamera iconi orqali darrov rasmga oling va izoh yozing. Saqlanganda ota-onalarga veb va Telegram orqali xabar yuboriladi.
          </span>
        </div>
        <span className="text-muted" style={{ fontSize: 11.5, fontWeight: 600 }}>
          {user?.fullName || 'Tarbiyachi'}
        </span>
      </div>

      {/* Summary Strip (matches AttendancePage) */}
      <section className="att-summary-strip" aria-label="Bolani topshirish ko‘rsatkichlari">
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: 'var(--brand-primary)' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums">{summary.total}</span>
            <span className="att-stat-title">Jami bolalar</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: '#0284c7' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: '#0284c7' }}>
              {summary.noticeCount}
            </span>
            <span className="att-stat-title">Ota-ona eslatmalari</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: 'var(--success-dot)' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: 'var(--success-text)' }}>
              {summary.pickedUp}
            </span>
            <span className="att-stat-title">Bugun topshirilgan</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: '#94a3b8' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {summary.waiting}
            </span>
            <span className="att-stat-title">Kutilmoqda</span>
          </div>
        </div>
      </section>

      {/* Handover Table (matches AttendanceTable) */}
      {isLoading ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="text-muted">Ma’lumotlar yuklanmoqda...</div>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div className="text-muted">Tanlangan guruh bo‘yicha tarbiyalanuvchilar topilmadi.</div>
        </div>
      ) : (
        <HandoverTable
          rows={filteredRows}
          onTogglePickedUp={handleTogglePickedUp}
          onUpdateNotes={handleUpdateNotes}
          onOpenCameraModal={(r) => setCameraRow(r)}
        />
      )}

      {/* Compact Camera Modal */}
      <HandoverCaptureModal
        isOpen={Boolean(cameraRow)}
        onClose={() => setCameraRow(null)}
        row={cameraRow}
        onSavePhoto={handleSavePhoto}
      />
    </div>
  );
};

export default HandoverPage;
