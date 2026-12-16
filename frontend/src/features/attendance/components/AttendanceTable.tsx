import React from 'react';
import type { AttendanceRecord } from '../types';
import { AttendanceToggle } from './AttendanceToggle';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  onTogglePresence: (id: string, isPresent: boolean) => void;
  onUpdateStatus?: (id: string, status: 'present' | 'absent' | 'late' | 'excused') => void;
  onUpdateNotes: (id: string, notes: string) => void;
}

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  records,
  onTogglePresence,
  onUpdateStatus,
  onUpdateNotes,
}) => {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 48, textAlign: 'center' }}>№</th>
              <th>Tarbiyalanuvchi</th>
              <th>Davomat (Keldi / Kelmadi)</th>
              <th>Ertalabki izoh</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r, idx) => (
              <tr key={r.id}>
                <td style={{ textAlign: 'center' }} className="tabular-nums text-muted">
                  {idx + 1}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--brand-soft)',
                        color: 'var(--brand-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {r.initials}
                    </div>
                    <div>
                      <div className="font-bold text-primary">{r.childName}</div>
                      <span className="text-muted" style={{ fontSize: 11.5 }}>
                        {r.groupName}
                      </span>
                      {((r.allergies && r.allergies.length > 0) || (r.dislikedFoods && r.dislikedFoods.length > 0) || r.foodNote) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {r.allergies && r.allergies.length > 0 && (
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: 9999,
                                background: '#fee2e2',
                                color: '#b91c1c',
                              }}
                            >
                              🚨 Allergiya: {r.allergies.join(', ')}
                            </span>
                          )}
                          {r.dislikedFoods && r.dislikedFoods.length > 0 && (
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: 9999,
                                background: '#fef3c7',
                                color: '#b45309',
                              }}
                              title={r.foodNote || undefined}
                            >
                              ⚠️ Yoqtirmaydi: {r.dislikedFoods.join(', ')}
                            </span>
                          )}
                          {r.foodNote && (
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 600,
                                padding: '2px 7px',
                                borderRadius: 9999,
                                background: '#f1f5f9',
                                color: '#475569',
                              }}
                            >
                              📝 {r.foodNote}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                {/* Davomat toggle switch (Rasm 2 dagi galochkali etalon switch) */}
                <td>
                  <div className="att-switch-cell" style={{ flexWrap: 'wrap', gap: 6 }}>
                    <AttendanceToggle
                      checked={r.isPresent}
                      onChange={(checked) => onTogglePresence(r.id, checked)}
                      title={r.isPresent ? 'Keldi' : 'Kelmadi'}
                    />
                    <span
                      className={`att-status-badge ${r.isPresent ? 'present' : 'absent'}`}
                    >
                      {r.isPresent ? 'Keldi' : 'Kelmadi'}
                    </span>
                    {!r.isPresent && onUpdateStatus && (
                      <select
                        className="med-status-select"
                        style={{ padding: '2px 6px', fontSize: 11.5, height: 26 }}
                        value={r.status === 'excused' ? 'excused' : 'absent'}
                        onChange={(e) =>
                          onUpdateStatus(r.id, e.target.value as 'absent' | 'excused')
                        }
                      >
                        <option value="absent">Sababsiz</option>
                        <option value="excused">Sababli (Kasal)</option>
                      </select>
                    )}
                  </div>
                </td>

                {/* Ertalabki izoh */}
                <td className="att-note-cell">
                  <input
                    type="text"
                    className="att-note-input"
                    placeholder="Ertalabki izoh yozing..."
                    value={r.notes}
                    onChange={(e) => onUpdateNotes(r.id, e.target.value)}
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

export default AttendanceTable;
