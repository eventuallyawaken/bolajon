import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import { useBranchSync } from '@/shared/hooks/useBranchSync';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { handoverApi } from '../api';
import type { HandoverChildItem, HandoverPickupRecord } from '../types';
import { HandoverChildCard } from '../components/HandoverChildCard';
import { HandoverCaptureModal } from '../components/HandoverCaptureModal';

type FilterStatus = 'all' | 'has_notice' | 'waiting' | 'picked_up';

export const HandoverPage: React.FC = () => {
  const branchSync = useBranchSync();
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [items, setItems] = useState<HandoverChildItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [modalChild, setModalChild] = useState<HandoverChildItem | null>(null);
  const [modalNotice, setModalNotice] = useState<HandoverPickupRecord | null>(null);
  const [modalEditRecord, setModalEditRecord] = useState<HandoverPickupRecord | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; caption: string } | null>(null);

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
      setItems(list);
    } catch {
      toast.error('Bolani topshirish ro‘yxatini yuklashda xatolik');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue(selectedGroupId, selectedDate);
  }, [selectedGroupId, selectedDate, branchSync, loadQueue]);

  const stats = useMemo(() => {
    const total = items.length;
    const noticeCount = items.filter((i) => i.pendingNotices.length > 0).length;
    const pickedUpCount = items.filter((i) => i.handoverStatus === 'picked_up').length;
    const waitingCount = total - pickedUpCount;
    return { total, noticeCount, pickedUpCount, waitingCount };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'has_notice' && item.pendingNotices.length === 0) return false;
      if (statusFilter === 'waiting' && item.handoverStatus === 'picked_up') return false;
      if (statusFilter === 'picked_up' && item.handoverStatus !== 'picked_up') return false;
      if (!q) return true;
      const inChild = item.childName.toLowerCase().includes(q) || item.primaryParentName.toLowerCase().includes(q);
      const inNotices = item.pendingNotices.some((n) => n.personName.toLowerCase().includes(q));
      const inDone = item.completedHandovers.some((n) => n.personName.toLowerCase().includes(q));
      return inChild || inNotices || inDone;
    });
  }, [items, searchTerm, statusFilter]);

  const handleOpenCreate = (child: HandoverChildItem, notice?: HandoverPickupRecord) => {
    setModalChild(child);
    setModalNotice(notice || null);
    setModalEditRecord(null);
  };

  const handleOpenEdit = (child: HandoverChildItem, record: HandoverPickupRecord) => {
    setModalChild(child);
    setModalNotice(null);
    setModalEditRecord(record);
  };

  const handleCloseModal = () => {
    setModalChild(null);
    setModalNotice(null);
    setModalEditRecord(null);
  };

  const handleModalSubmit = async (payload: {
    personName: string;
    relation: string;
    phone: string;
    handoverPhotoUrl?: string;
    handoverNotes?: string;
  }) => {
    if (!modalChild) return;
    if (modalEditRecord) {
      await handoverApi.updateNote(modalEditRecord.id, {
        handoverNotes: payload.handoverNotes || '',
        ...(payload.handoverPhotoUrl !== undefined
          ? { handoverPhotoUrl: payload.handoverPhotoUrl }
          : { handoverPhotoUrl: '' }),
      });
      toast.success('Topshirish izohi va foto yangilandi!');
    } else {
      await handoverApi.completeHandover({
        childId: modalChild.childId,
        pickupId: modalNotice?.id,
        date: selectedDate,
        personName: payload.personName,
        relation: payload.relation,
        phone: payload.phone,
        handoverPhotoUrl: payload.handoverPhotoUrl,
        handoverNotes: payload.handoverNotes,
      });
      toast.success(`"${modalChild.childName}" muvaffaqiyatli topshirildi!`);
    }
    await loadQueue(selectedGroupId, selectedDate);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Filters Header */}
      <div className="attendance-controls">
        <div className="attendance-filters" style={{ flexWrap: 'wrap' }}>
          <select
            className="branch-select"
            style={{ width: 'auto', minWidth: 'min(100%, 220px)' }}
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
          >
            <option value="all">Barcha guruhlar ({items.length} ta bola)</option>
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
            className="form-control"
            style={{ width: 'min(100%, 240px)' }}
            placeholder="Bola, ota-ona yoki olib ketuvchi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Summary KPIs */}
      <section className="att-summary-strip" aria-label="Topshirish ko‘rsatkichlari">
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: 'var(--brand-primary)' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums">{stats.total}</span>
            <span className="att-stat-title">Jami bolalar</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: '#0284c7' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: '#0284c7' }}>
              {stats.noticeCount}
            </span>
            <span className="att-stat-title">Ota-ona eslatmalari</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: 'var(--success-dot)' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: 'var(--success-text)' }}>
              {stats.pickedUpCount}
            </span>
            <span className="att-stat-title">Bugun topshirilgan</span>
          </div>
        </div>
        <div className="att-stat-box">
          <span className="att-stat-dot" style={{ background: '#f59e0b' }} />
          <div className="att-stat-info">
            <span className="att-stat-count tabular-nums" style={{ color: '#b45309' }}>
              {stats.waitingCount}
            </span>
            <span className="att-stat-title">Kutilmoqda</span>
          </div>
        </div>
      </section>

      {/* Status Filter Tabs */}
      <div className="handover-status-tabs">
        {(
          [
            { key: 'all', label: `Barchasi (${stats.total})` },
            { key: 'has_notice', label: `Ota-ona eslatmasi (${stats.noticeCount})` },
            { key: 'waiting', label: `Kutilmoqda (${stats.waitingCount})` },
            { key: 'picked_up', label: `Topshirilgan (${stats.pickedUpCount})` },
          ] as { key: FilterStatus; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`handover-tab-btn ${statusFilter === tab.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      {isLoading ? (
        <div className="card" style={{ padding: '48px 20px', textAlign: 'center' }}>
          <div className="text-muted">Bolani topshirish ro‘yxati yuklanmoqda...</div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="card" style={{ padding: '48px 20px', textAlign: 'center' }}>
          <div className="text-muted">Tanlangan filter bo‘yicha tarbiyalanuvchilar topilmadi.</div>
        </div>
      ) : (
        <div className="handover-grid">
          {filteredItems.map((item) => (
            <HandoverChildCard
              key={item.childId}
              item={item}
              onStartHandover={handleOpenCreate}
              onEditCompleted={handleOpenEdit}
              onPreviewPhoto={(url, caption) => setPreviewPhoto({ url, caption })}
            />
          ))}
        </div>
      )}

      {/* Capture / Confirm Handover Modal */}
      <HandoverCaptureModal
        isOpen={Boolean(modalChild)}
        onClose={handleCloseModal}
        child={modalChild}
        activeNotice={modalNotice}
        editRecord={modalEditRecord}
        onSubmit={handleModalSubmit}
      />

      {/* Photo Lightbox Preview */}
      <Modal
        isOpen={Boolean(previewPhoto)}
        onClose={() => setPreviewPhoto(null)}
        title={previewPhoto?.caption || 'Topshirish fotosi'}
        size="lg"
        footer={
          <Button variant="secondary" type="button" onClick={() => setPreviewPhoto(null)}>
            Yopish
          </Button>
        }
      >
        {previewPhoto && (
          <img
            src={previewPhoto.url}
            alt={previewPhoto.caption}
            style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 10 }}
          />
        )}
      </Modal>
    </div>
  );
};

export default HandoverPage;
