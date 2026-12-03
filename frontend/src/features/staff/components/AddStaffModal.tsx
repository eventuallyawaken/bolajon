import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { groupsApi } from '@/features/groups/api';
import type { KindergartenGroup } from '@/features/groups/types';
import type { CreateStaffInput, StaffRole } from '../types';

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreateStaffInput) => Promise<void>;
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;

function suggestLoginFromName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/['‘’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join('.');
  const rand = Math.floor(10 + Math.random() * 90);
  return cleaned.length >= 2 ? `${cleaned}${rand}` : `xodim${Math.floor(100 + Math.random() * 900)}`;
}

export const AddStaffModal: React.FC<AddStaffModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [groups, setGroups] = useState<KindergartenGroup[]>([]);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<StaffRole>('Tarbiyachi');
  const [phone, setPhone] = useState('+998 ');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(true);
  const [groupAssigned, setGroupAssigned] = useState('');
  const [salary, setSalary] = useState(4000000);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    groupsApi.getGroups().then((list) => {
      setGroups(list);
      if (list.length > 0) {
        setGroupAssigned((prev) => prev || list[0].name);
      }
    });
  }, [isOpen]);

  const handleGenerateCredentials = () => {
    setUsername(suggestLoginFromName(fullName));
    if (!password.trim()) {
      setPassword(`Blj${Math.floor(1000 + Math.random() * 9000)}!`);
    }
    setShowPass(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.warning('Iltimos, xodimning F.I.Sh. va telefon raqamini to‘liq kiriting.');
      return;
    }
    const cleanUsername = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(cleanUsername)) {
      toast.warning('Login kamida 3 ta belgi (lotin harf, raqam, ., _, -) bo‘lishi kerak.');
      return;
    }
    if (password.trim().length < 6) {
      toast.warning('Kirish paroli kamida 6 ta belgidan iborat bo‘lishi kerak.');
      return;
    }

    try {
      setIsSaving(true);
      await onSubmit({
        fullName: fullName.trim(),
        role,
        phone: phone.trim(),
        username: cleanUsername,
        password: password.trim(),
        groupAssigned: role === 'Tarbiyachi' || role === 'Yordamchi tarbiyachi' ? groupAssigned : undefined,
        salary: Number(salary) || 0,
      });
      setFullName('');
      setPhone('+998 ');
      setUsername('');
      setPassword('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Yangi xodim qo‘shish" size="md">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            Xodim F.I.Sh. *
          </label>
          <input
            type="text"
            className="branch-select"
            style={{ width: '100%', height: 40 }}
            placeholder="Masalan: Ra’no Rustamova"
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

        {/* Tizimga kirish ma'lumotlari (Login va Parol) */}
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: 'var(--bg-canvas)',
            border: '1.5px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>
              🔐 Tizimga kirish uchun Login va Parol
            </strong>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: 11.5, padding: '3px 9px' }}
              onClick={handleGenerateCredentials}
            >
              ⚡ Avto yaratish
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                Kirish logini *
              </label>
              <input
                type="text"
                className="branch-select"
                style={{ width: '100%', height: 38, background: 'var(--bg-surface)' }}
                placeholder="masalan: rano.tarbiyachi"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 5 }}>
                Kirish paroli *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="branch-select"
                  style={{ width: '100%', height: 38, paddingRight: 34, background: 'var(--bg-surface)' }}
                  placeholder="Kamida 6 ta belgi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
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

          <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            ℹ️ Xodim kirish sahifasida ushbu <strong>Login</strong> (yoki telefon raqami) hamda parol bilan darhol tizimga kira oladi.
          </span>
        </div>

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

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saqlanmoqda...' : 'Xodimni saqlash'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
