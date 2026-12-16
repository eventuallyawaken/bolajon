import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import type { StaffMember, CreateStaffInput, UpdateStaffInput } from '../types';
import { staffApi } from '../api';
import { StaffTable } from '../components/StaffTable';
import { AddStaffModal } from '../components/AddStaffModal';
import { EditStaffModal } from '../components/EditStaffModal';
import { Button } from '@/shared/ui/Button';
import { useBranchSync } from '@/shared/hooks/useBranchSync';
import { useT } from '@/shared/i18n';

export const StaffPage: React.FC = () => {
  const { t } = useT();
  const branchSync = useBranchSync();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    staffApi
      .getStaffList()
      .then((res) => {
        if (!active) return;
        setStaffList(res);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branchSync]);

  const filteredStaff = useMemo(() => {
    return staffList.filter((st) => {
      if (roleFilter !== 'all' && st.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          st.fullName.toLowerCase().includes(q) ||
          st.phone.includes(q) ||
          (st.username && st.username.toLowerCase().includes(q)) ||
          (st.groupAssigned && st.groupAssigned.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [staffList, roleFilter, searchQuery]);

  const handleCreateStaff = async (input: CreateStaffInput) => {
    try {
      const created = await staffApi.createStaff(input);
      setStaffList((prev) => [created, ...prev]);
      setIsModalOpen(false);
      toast.success(
        `"${created.fullName}" jamoaga qo‘shildi! Login: ${created.username || created.phone}`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Xodimni saqlashda xatolik yuz berdi');
      throw err;
    }
  };

  const handleUpdateStaff = async (id: string, input: UpdateStaffInput) => {
    try {
      const updated = await staffApi.updateStaff(id, input);
      setStaffList((prev) => prev.map((s) => (s.id === id ? updated : s)));
      setEditingStaff(null);
      toast.success(`"${updated.fullName}" ma’lumotlari yangilandi!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Xodimni yangilashda xatolik yuz berdi');
      throw err;
    }
  };

  const handleDeleteStaff = async (id: string, name: string) => {
    if (!window.confirm(`"${name}"ni ro‘yxatdan o‘chirishni xohlaysizmi?`)) return;
    try {
      await staffApi.deleteStaff(id);
      setStaffList((prev) => prev.filter((s) => s.id !== id));
      toast.warn(`"${name}" jamoa tarkibidan chiqarildi.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Xodimni o‘chirishda xatolik yuz berdi');
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="text-muted">{t('staff.loading')}</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Control bar */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flex: '1 1 240px', minWidth: 0, maxWidth: '100%', flexWrap: 'wrap' }}>
            <div className="search-box" style={{ width: 280 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="search"
                placeholder={t('staff.search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <button
                type="button"
                className={`chip ${roleFilter === 'all' ? 'active' : ''}`}
                onClick={() => setRoleFilter('all')}
              >
                {t('common.all')} ({staffList.length})
              </button>
              <button
                type="button"
                className={`chip ${roleFilter === 'Tarbiyachi' ? 'active' : ''}`}
                onClick={() => setRoleFilter('Tarbiyachi')}
              >
                Tarbiyachilar
              </button>
              <button
                type="button"
                className={`chip ${roleFilter === 'Hamshira' ? 'active' : ''}`}
                onClick={() => setRoleFilter('Hamshira')}
              >
                Hamshira
              </button>
              <button
                type="button"
                className={`chip ${roleFilter === 'Bosh oshpaz' ? 'active' : ''}`}
                onClick={() => setRoleFilter('Bosh oshpaz')}
              >
                Oshxona
              </button>
            </div>
          </div>

          <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
            {t('staff.add')}
          </Button>
        </div>
      </div>

      {/* Staff Table */}
      <StaffTable
        staffList={filteredStaff}
        onEditStaff={(st) => setEditingStaff(st)}
        onDeleteStaff={handleDeleteStaff}
      />

      {/* Add Staff Modal */}
      <AddStaffModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateStaff}
      />

      {/* Edit Staff Modal */}
      <EditStaffModal
        staff={editingStaff}
        onClose={() => setEditingStaff(null)}
        onSubmit={handleUpdateStaff}
      />
    </div>
  );
};

export default StaffPage;
