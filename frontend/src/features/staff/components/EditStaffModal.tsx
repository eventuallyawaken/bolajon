import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import type { StaffMember, StaffRole, UpdateStaffInput } from '../types';

interface EditStaffModalProps {
  staff: StaffMember | null;
  onClose: () => void;
  onSubmit: (id: string, input: UpdateStaffInput) => Promise<void>;
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;

export const EditStaffModal: React.FC<EditStaffModalProps> = ({
  staff,
  onClose,
  onSubmit,
}) => {
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<StaffRole>('Tarbiyachi');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [groupAssigned, setGroupAssigned] = useState('');
  const [salary, setSalary] = useState(0);
  const [status, setStatus] = useState<'active' | 'leave'>('active');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!staff) return;
    setFullName(staff.fullName);
    setRole(staff.role);
    setPhone(staff.phone);
    setUsername(staff.username || '');
    setPassword('');
    setGroupAssigned(staff.groupAssigned || '');
    setSalary(staff.salary);
    setStatus(staff.status);
    groupsApi.getGroups().then(setGroups);
  }, [staff]);

  if (!staff) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.warning('F.I.Sh. va telefon raqami kiritilishi shart.');
      return;
    }
    const cleanUser = username.trim().toLowerCase();
    if (cleanUser && !USERNAME_REGEX.test(cleanUser)) {
      toast.warning('Login kamida 3 ta belgi (faqat lotin harf, raqam, ., _, -) bo‘lishi kerak.');
      return;
    }
    if (password.trim() && password.trim().length < 6) {
      toast.warning('Yangi parol kamida 6 ta belgidan iborat bo‘lishi kerak.');
      return;
    }

    try {
      setIsSaving(true);
      await onSubmit(staff.id, {
        fullName: fullName.trim(),
        role,
        phone: phone.trim(),
        username: cleanUser,
        ...(password.trim() ? { password: password.trim() } : {}),
        groupAssigned:
          role === 'Tarbiyachi' || role === 'Yordamchi tarbiyachi'
            ? groupAssigned || undefined
            : undefined,
        salary: Number(salary) || 0,
        status,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={Boolean(staff)} onClose={onClose} title={`Xodimni tahrirlash — ${staff.fullName}`} size="md">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            Xodim F.I.Sh. *
          </label>
          <input
            type="text"
            className="branch-select"
            style={{ width: '100%', height: 40 }}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Lavozimi
            </label>
            <select
              className="branch-select"
              style={{ width: '100%', height: 40 }}
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
            >
              <option value="Tarbiyachi">Tarbiyachi</option>
              <option value="Yordamchi tarbiyachi">Yordamchi tarbiyachi</option>
              <option value="Hamshira">Hamshira</option>
              <option value="Bosh oshpaz">Bosh oshpaz</option>
              <option value="Bosh hisobchi">Bosh hisobchi</option>
              <option value="Direktor">Direktor</option>
              <option value="Qo‘riqchi / Qorovul">Qo‘riqchi / Qorovul</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Telefon raqami *
            </label>
            <input
              type="text"
              className="branch-select"
              style={{ width: '100%', height: 40 }}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border-light)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              Kirish logini (Username)
            </label>
            <input
              type="text"
              className="branch-select"
              style={{ width: '100%', height: 38, background: 'var(--bg-surface)' }}
              placeholder="masalan: rano.tarbiyachi"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              Yangi parol (o‘zgartirish uchun)
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                className="branch-select"
                style={{ width: '100%', height: 38, paddingRight: 34, background: 'var(--bg-surface)' }}
                placeholder="Bo‘sh = o‘zgarmaydi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
        </div>

        {(role === 'Tarbiyachi' || role === 'Yordamchi tarbiyachi') && (
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Biriktirilgan guruh
            </label>
            <select
              className="branch-select"
              style={{ width: '100%', height: 40 }}
              value={groupAssigned}
              onChange={(e) => setGroupAssigned(e.target.value)}
            >
              <option value="">Biriktirilmagan</option>
              {groups.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Oylik maoshi (so‘m)
            </label>
            <input
              type="number"
              className="branch-select"
              style={{ width: '100%', height: 40 }}
              value={salary}
              onChange={(e) => setSalary(Number(e.target.value))}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Ish holati
            </label>
            <select
              className="branch-select"
              style={{ width: '100%', height: 40 }}
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'leave')}
            >
              <option value="active">Faol</option>
              <option value="leave">Mehnat ta’tili</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saqlanmoqda...' : 'O‘zgarishlarni saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
