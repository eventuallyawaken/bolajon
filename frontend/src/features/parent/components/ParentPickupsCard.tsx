import React from 'react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import type { PickupAuthorizationRecord } from '../types';
import { useT } from '@/shared/i18n';

interface ParentPickupsCardProps {
  pickups: PickupAuthorizationRecord[];
  onOpenCreate: () => void;
  onCancelPickup: (id: string) => void;
}

export const ParentPickupsCard: React.FC<ParentPickupsCardProps> = ({
  pickups,
  onOpenCreate,
  onCancelPickup,
}) => {
  const { t } = useT();

  return (
    <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
            🚗 {t('pickup.sectionTitle')}
          </h3>
          <p className="text-muted" style={{ margin: '3px 0 0 0', fontSize: 12.5 }}>
            {t('pickup.sectionSubtitle')}
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={onOpenCreate}>
          + {t('pickup.addBtn')}
        </Button>
      </div>

      {pickups.length === 0 ? (
        <div
          style={{
            padding: '16px 14px',
            borderRadius: 10,
            background: 'var(--bg-canvas)',
            border: '1px dashed var(--border-light)',
            fontSize: 13,
            color: 'var(--text-muted)',
            textAlign: 'center',
          }}
        >
          {t('pickup.empty')}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 12 }}>
          {pickups.map((p) => {
            const isPickedUp = p.status === 'picked_up';
            return (
              <div
                key={p.id}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: `1px solid ${isPickedUp ? '#bbf7d0' : 'var(--border-light)'}`,
                  background: isPickedUp ? 'rgba(22, 163, 74, 0.05)' : 'var(--bg-surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {p.photoUrl ? (
                      <img
                        src={p.photoUrl}
                        alt={p.personName}
                        style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          background: 'var(--brand-soft)',
                          color: 'var(--brand-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: 16,
                          flexShrink: 0,
                        }}
                      >
                        🚗
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                        {p.personName}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {p.relation} • <span className="tabular-nums">{p.phone}</span>
                      </div>
                    </div>
                  </div>

                  <Badge variant={isPickedUp ? 'success' : 'warning'}>
                    {isPickedUp ? t('pickup.statusPickedUp') : t('pickup.statusActive')}
                  </Badge>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span>📅 {p.pickupDate}{p.expectedTime ? ` (${p.expectedTime})` : ''}</span>
                  {p.passportInfo && <span>🪪 {p.passportInfo}</span>}
                </div>

                {p.notes && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    📝 {p.notes}
                  </div>
                )}

                {isPickedUp && p.confirmedByName && (
                  <div style={{ fontSize: 11.5, color: '#15803d', fontWeight: 600 }}>
                    ✓ {t('pickup.confirmedBy')}: {p.confirmedByName}
                    {p.pickedUpAt ? ` (${p.pickedUpAt.slice(11, 16)})` : ''}
                  </div>
                )}

                {isPickedUp && (p.handoverPhotoUrl || p.handoverNotes) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      padding: 8,
                      borderRadius: 8,
                      background: 'var(--bg-surface)',
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    {p.handoverPhotoUrl && (
                      <img
                        src={p.handoverPhotoUrl}
                        alt="Topshirish fotosi"
                        style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                      />
                    )}
                    {p.handoverNotes && (
                      <div style={{ fontSize: 12, color: 'var(--text-primary)' }}>
                        <strong>Tarbiyachi izohi:</strong> {p.handoverNotes}
                      </div>
                    )}
                  </div>
                )}

                {!isPickedUp && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ fontSize: 11.5, padding: '4px 10px', color: 'var(--danger-text)', borderColor: '#fca5a5' }}
                      onClick={() => onCancelPickup(p.id)}
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
