import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { UserProfileSettingsSection } from '@/features/settings/components/UserProfileSettingsSection';
import { useT } from '@/shared/i18n';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { useParentPortal } from '../context/ParentPortalContext';
import type { ParentChild, PickupAuthorizationRecord } from '../types';
import { parentApi } from '../api';
import { FoodPreferencesModal } from '../components/FoodPreferencesModal';
import { ParentPickupsCard } from '../components/ParentPickupsCard';
import { PickupAuthorizationModal } from '../components/PickupAuthorizationModal';

export const ParentProfilePage: React.FC = () => {
  const { t } = useT();
  const { childrenList, activeChild, refreshChildren } = useParentPortal();
  const [editingFoodChild, setEditingFoodChild] = useState<ParentChild | null>(null);
  const [pickups, setPickups] = useState<PickupAuthorizationRecord[]>([]);
  const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);

  const loadPickups = useCallback(async (childId?: string) => {
    if (!childId) {
      setPickups([]);
      return;
    }
    try {
      const list = await parentApi.getChildPickups(childId);
      setPickups(list);
    } catch {
      setPickups([]);
    }
  }, []);

  useEffect(() => {
    void loadPickups(activeChild?.id);
  }, [activeChild?.id, loadPickups]);

  const handleCancelPickup = async (pickupId: string) => {
    if (!activeChild) return;
    try {
      await parentApi.cancelChildPickup(activeChild.id, pickupId);
      setPickups((prev) => prev.filter((p) => p.id !== pickupId));
      toast.info(t('pickup.cancelled'));
    } catch {
      toast.error(t('pickup.cancelError'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <UserProfileSettingsSection />

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{t('nav.children')}</h3>
        </div>
        <div style={{ padding: 20 }}>
          {childrenList.length === 0 ? (
            <p className="text-muted" style={{ margin: 0 }}>{t('parent.noChildrenDesc')}</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 }}>
              {childrenList.map((child) => (
                <div
                  key={child.id}
                  style={{
                    padding: 16,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-canvas)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>{child.fullName}</strong>
                    <Badge variant="success">{t('common.active')}</Badge>
                  </div>
                  <span className="text-secondary" style={{ fontSize: 13 }}>
                    {child.groupName} &bull; {child.branchName}
                  </span>
                  <span className="text-muted" style={{ fontSize: 12.5 }}>
                    {t('parent.teacherContact')}: {child.teacherName} ({child.teacherPhone})
                  </span>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {child.allergies.length > 0 && (
                      <Badge variant="danger">🚨 {child.allergies.join(', ')}</Badge>
                    )}
                    {child.dislikedFoods?.length > 0 && (
                      <Badge variant="warning">⚠️ {t('parent.dislikedShortLabel')}: {child.dislikedFoods.join(', ')}</Badge>
                    )}
                  </div>
                  {child.foodNote && (
                    <span className="text-muted" style={{ fontSize: 12 }}>
                      📝 {child.foodNote}
                    </span>
                  )}

                  <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingFoodChild(child)}
                    >
                      🍽 {t('parent.editFoodPrefsBtn')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {activeChild && (
        <>
          <ParentPickupsCard
            pickups={pickups}
            onOpenCreate={() => setIsPickupModalOpen(true)}
            onCancelPickup={(id) => void handleCancelPickup(id)}
          />

          <PickupAuthorizationModal
            isOpen={isPickupModalOpen}
            onClose={() => setIsPickupModalOpen(false)}
            childId={activeChild.id}
            childName={activeChild.fullName}
            onCreated={(rec) => setPickups((prev) => [rec, ...prev])}
          />
        </>
      )}

      {editingFoodChild && (
        <FoodPreferencesModal
          isOpen={Boolean(editingFoodChild)}
          onClose={() => setEditingFoodChild(null)}
          child={editingFoodChild}
          onSaved={refreshChildren}
        />
      )}
    </div>
  );
};

export default ParentProfilePage;
