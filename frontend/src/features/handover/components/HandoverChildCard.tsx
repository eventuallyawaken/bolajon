import React from 'react';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import type { HandoverChildItem, HandoverPickupRecord } from '../types';

interface HandoverChildCardProps {
  item: HandoverChildItem;
  onStartHandover: (child: HandoverChildItem, notice?: HandoverPickupRecord) => void;
  onEditCompleted: (child: HandoverChildItem, record: HandoverPickupRecord) => void;
  onPreviewPhoto: (url: string, caption: string) => void;
}

export const HandoverChildCard: React.FC<HandoverChildCardProps> = ({
  item,
  onStartHandover,
  onEditCompleted,
  onPreviewPhoto,
}) => {
  const hasNotice = item.pendingNotices.length > 0;
  const isDone = item.handoverStatus === 'picked_up';
  const latestDone = item.completedHandovers[0];

  const cardClass = [
    'handover-card',
    hasNotice ? 'has-notice' : isDone ? 'is-done' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={cardClass}>
      {/* Child Header */}
      <div className="handover-card-head">
        <div className="handover-child-info">
          <div className="handover-avatar">{item.initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>
              {item.childName}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {item.groupName} • {item.primaryParentName}{' '}
              {item.primaryParentPhone && <span className="tabular-nums">({item.primaryParentPhone})</span>}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          {hasNotice ? (
            <Badge variant="info">Ota-ona eslatmasi</Badge>
          ) : isDone ? (
            <Badge variant="success">✅ Topshirildi</Badge>
          ) : (
            <Badge variant="warning">Kutilmoqda</Badge>
          )}
          <span style={{ fontSize: 11, color: item.isPresentToday ? '#15803d' : 'var(--text-muted)', fontWeight: 600 }}>
            {item.isPresentToday ? 'Bugun bog‘chada' : 'Bugun kelmagan'}
          </span>
        </div>
      </div>

      {/* Parent morning attendance note if exists */}
      {item.morningNote && (
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', background: 'var(--bg-canvas)', padding: '6px 10px', borderRadius: 8 }}>
          📝 Ertalabki izoh: {item.morningNote}
        </div>
      )}

      {/* Pending Parent Pickup Notices */}
      {item.pendingNotices.map((notice) => (
        <div key={notice.id} className="handover-notice-box">
          <div className="handover-notice-title">
            <span>🚗 Ota-onadan olib ketish eslatmasi</span>
            {notice.expectedTime && <span className="tabular-nums">🕒 {notice.expectedTime}</span>}
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {notice.parentPhotoUrl && (
              <img
                src={notice.parentPhotoUrl}
                alt={notice.personName}
                className="handover-photo-thumb"
                style={{ width: 50, height: 50 }}
                onClick={() => onPreviewPhoto(notice.parentPhotoUrl, `${item.childName} — ${notice.personName}`)}
              />
            )}
            <div style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.45, flex: 1, minWidth: 0 }}>
              <div>
                <strong>{notice.personName}</strong> ({notice.relation})
              </div>
              {notice.phone && <div className="text-muted tabular-nums">📞 {notice.phone}</div>}
              {notice.passportInfo && <div className="text-muted">🪪 {notice.passportInfo}</div>}
              {notice.parentNotes && <div style={{ marginTop: 2 }}>📝 {notice.parentNotes}</div>}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onStartHandover(item, notice)}
            >
              📸 Eslatma bo‘yicha topshirish
            </Button>
          </div>
        </div>
      ))}

      {/* No parent notice fallback hint */}
      {!hasNotice && !isDone && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-canvas)', padding: '9px 12px', borderRadius: 8 }}>
          Ota-ona tomonidan boshqa shaxsga eslatma yuborilmagan — ota-onasi ({item.primaryParentName}) ga yoki boshqa vakilga topshirishingiz mumkin.
        </div>
      )}

      {/* Completed Handover Summary */}
      {latestDone && (
        <div className="handover-done-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, color: '#15803d' }}>
            <span>
              ✅ Topshirildi: {latestDone.personName} ({latestDone.relation})
            </span>
            {latestDone.pickedUpAt && (
              <span className="tabular-nums">{latestDone.pickedUpAt.slice(11, 16)}</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            {latestDone.handoverPhotoUrl && (
              <img
                src={latestDone.handoverPhotoUrl}
                alt={`${item.childName} topshirish fotosi`}
                className="handover-photo-thumb"
                onClick={() =>
                  onPreviewPhoto(
                    latestDone.handoverPhotoUrl,
                    `${item.childName} — topshirish fotosi`
                  )
                }
              />
            )}
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45, flex: 1 }}>
              <div>
                <strong>Topshirdi:</strong> {latestDone.confirmedByName || 'Tarbiyachi'}
              </div>
              {latestDone.parentNotes && (
                <div>
                  <strong>Ota-ona eslatmasi:</strong> {latestDone.parentNotes}
                </div>
              )}
              {latestDone.handoverNotes ? (
                <div style={{ marginTop: 3, color: 'var(--text-primary)' }}>
                  <strong>📝 Izoh:</strong> {latestDone.handoverNotes}
                </div>
              ) : (
                <div style={{ marginTop: 3, fontStyle: 'italic' }} className="text-muted">
                  Topshirish izohi yozilmagan
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditCompleted(item, latestDone)}
            >
              ✏️ Izoh / Foto qo‘shish
            </Button>
          </div>
        </div>
      )}

      {/* Default Handover Action when no pending notice (or extra handover) */}
      {!hasNotice && !isDone && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onStartHandover(item)}
          >
            📸 Bolani topshirish
          </Button>
        </div>
      )}
    </article>
  );
};
