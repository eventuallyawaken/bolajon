import React from 'react';
import { AttendanceToggle } from '@/features/attendance/components/AttendanceToggle';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import type { HandoverRowState } from '../types';

interface HandoverTableProps {
  rows: HandoverRowState[];
  onTogglePickedUp: (childId: string, isPickedUp: boolean) => void;
  onUpdateNotes: (childId: string, notes: string) => void;
  onOpenCameraModal: (row: HandoverRowState) => void;
}

export const HandoverTable: React.FC<HandoverTableProps> = ({
  rows,
  onTogglePickedUp,
  onUpdateNotes,
  onOpenCameraModal,
}) => {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 48, textAlign: 'center' }}>№</th>
              <th>Tarbiyalanuvchi</th>
              <th>Olib ketuvchi / Eslatma</th>
              <th>Topshirish (Ha / Yo‘q)</th>
              <th style={{ width: 120, textAlign: 'center' }}>Rasm qo‘shish</th>
              <th>Izoh</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.childId}>
                <td style={{ textAlign: 'center' }} className="tabular-nums text-muted">
                  {idx + 1}
                </td>

                {/* Tarbiyalanuvchi */}
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <UserAvatar fullName={row.childName} size={34} fontSize={12} />
                    <div>
                      <div className="font-bold text-primary">{row.childName}</div>
                      <span className="text-muted" style={{ fontSize: 11.5 }}>
                        {row.groupName}
                        {!row.isPresentToday ? ' • Bugun kelmagan' : ''}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Olib ketuvchi va Ota-ona eslatmasi */}
                <td>
                  {row.hasParentNotice ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div className="handover-notice-pill">
                        {row.noticeParentPhotoUrl && (
                          <img
                            src={row.noticeParentPhotoUrl}
                            alt={row.noticePersonName}
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: '9999px',
                              objectFit: 'cover',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <span>
                          🚗 {row.noticePersonName} ({row.noticeRelation})
                        </span>
                      </div>
                      <div className="text-muted" style={{ fontSize: 11.5 }}>
                        {[
                          row.noticePhone,
                          row.noticeExpectedTime ? `🕒 ${row.noticeExpectedTime}` : '',
                          row.noticePassportInfo ? `🪪 ${row.noticePassportInfo}` : '',
                          row.noticeParentNotes ? `📝 ${row.noticeParentNotes}` : '',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {row.primaryParentName} <span className="text-muted" style={{ fontWeight: 500 }}>(Ota-onasi)</span>
                      </div>
                      {row.primaryParentPhone && (
                        <div className="text-muted tabular-nums" style={{ fontSize: 11.5 }}>
                          {row.primaryParentPhone}
                        </div>
                      )}
                    </div>
                  )}
                </td>

                {/* Davomatdek Toggle Switch */}
                <td>
                  <div className="att-switch-cell">
                    <AttendanceToggle
                      checked={row.isPickedUp}
                      onChange={(checked) => onTogglePickedUp(row.childId, checked)}
                      title={row.isPickedUp ? 'Topshirildi' : 'Kutilmoqda'}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className={`att-status-badge ${row.isPickedUp ? 'present' : 'absent'}`}>
                        {row.isPickedUp ? 'Topshirildi' : 'Kutilmoqda'}
                      </span>
                      {row.isPickedUp && row.pickedUpAt && (
                        <span className="text-muted tabular-nums" style={{ fontSize: 10.5 }}>
                          {row.pickedUpAt.slice(11, 16)}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                {/* Rasm qo‘shish — Kamera iconi yoki kichkina dumaloq rasm */}
                <td style={{ textAlign: 'center' }}>
                  {row.handoverPhotoUrl ? (
                    <button
                      type="button"
                      className="handover-photo-avatar-btn"
                      onClick={() => onOpenCameraModal(row)}
                      title="Topshirish rasmi — ko‘rish yoki qayta olish"
                    >
                      <UserAvatar
                        fullName={row.childName}
                        avatarUrl={row.handoverPhotoUrl}
                        size={40}
                        borderColor="#10b981"
                      />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="handover-cam-icon-btn"
                      onClick={() => onOpenCameraModal(row)}
                      title="Kamera orqali rasmga olish"
                      aria-label={`${row.childName} uchun rasmga olish`}
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                      </svg>
                    </button>
                  )}
                </td>

                {/* Inline Izoh (huddi davomatdagidek) */}
                <td className="att-note-cell">
                  <input
                    type="text"
                    className="att-note-input"
                    placeholder="Izoh yozing..."
                    value={row.handoverNotes}
                    onChange={(e) => onUpdateNotes(row.childId, e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
