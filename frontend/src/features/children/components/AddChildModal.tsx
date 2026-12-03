import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import type { CreateChildInput } from '../types';
import type { KindergartenGroup } from '@/features/groups/types';
import { groupsApi } from '@/features/groups/api';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';

interface AddChildModalProps {
  isOpen: boolean;
  groups?: KindergartenGroup[];
  onClose: () => void;
  onSubmit: (input: CreateChildInput) => Promise<void> | void;
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;

function suggestParentLogin(parentName: string): string {
  const cleaned = parentName
    .toLowerCase()
    .replace(/['‘’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join('.');
  const rand = Math.floor(10 + Math.random() * 90);
  return cleaned.length >= 2 ? `${cleaned}${rand}` : `otaona${Math.floor(100 + Math.random() * 900)}`;
}

export const AddChildModal: React.FC<AddChildModalProps> = ({
  isOpen,
  groups: propGroups,
  onClose,
  onSubmit,
}) => {
  const [liveGroups, setLiveGroups] = useState<KindergartenGroup[]>(propGroups || []);
  const [showPass, setShowPass] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<CreateChildInput>({
    fullName: '',
    birthDate: '',
    gender: 'male',
    groupName: propGroups?.[0]?.name || '',
    parentName: '',
    parentPhone: '+998 ',
    parentUsername: '',
    parentPassword: '',
    allergies: '',
    dislikedFoods: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (propGroups && propGroups.length > 0) {
      setLiveGroups(propGroups);
      setFormData((prev) => ({
        ...prev,
        groupName: prev.groupName || propGroups[0].name,
      }));
      return;
    }
    groupsApi.getGroups().then((list) => {
      setLiveGroups(list);
      if (list.length > 0) {
        setFormData((prev) => ({ ...prev, groupName: prev.groupName || list[0].name }));
      }
    });
  }, [isOpen, propGroups]);

  if (!isOpen) return null;

  const handleGenerateCredentials = () => {
    setFormData((prev) => ({
      ...prev,
      parentUsername: suggestParentLogin(prev.parentName),
      parentPassword:
        prev.parentPassword?.trim() || `Ota${Math.floor(1000 + Math.random() * 9000)}!`,
    }));
    setShowPass(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.parentPhone.trim() || !formData.groupName.trim()) {
      toast.warning('Bola ismi, guruhi va ota-ona telefon raqamini kiriting.');
      return;
    }
    const cleanLogin = formData.parentUsername.trim().toLowerCase();
    if (!USERNAME_REGEX.test(cleanLogin)) {
      toast.warning('Ota-ona logini kamida 3 ta belgi (lotin harf, raqam, ., _, -) bo‘lishi kerak.');
      return;
    }
    if (formData.parentPassword.trim().length < 6) {
      toast.warning('Ota-ona paroli kamida 6 ta belgidan iborat bo‘lishi kerak.');
      return;
    }

    try {
      setIsSaving(true);
      await onSubmit({
        ...formData,
        parentUsername: cleanLogin,
        parentPassword: formData.parentPassword.trim(),
      });
      setFormData({
        fullName: '',
        birthDate: '',
        gender: 'male',
        groupName: liveGroups[0]?.name || '',
        parentName: '',
        parentPhone: '+998 ',
        parentUsername: '',
        parentPassword: '',
        allergies: '',
        dislikedFoods: '',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yangi bola qabuli"
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="addChildForm" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saqlanmoqda...' : 'Bog‘chaga qabul qilish'}
          </Button>
        </>
      }
    >
      <form id="addChildForm" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Bolaning F.I.Sh *</label>
          <input
            type="text"
            className="form-input"
            placeholder="Masalan: Jasur Aliyev"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Tug‘ilgan sanasi *</label>
            <input
              type="date"
              className="form-input"
              value={formData.birthDate}
              onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Jinsi *</label>
            <select
              className="form-select"
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'male' | 'female' })}
            >
              <option value="male">O‘g‘il bola</option>
              <option value="female">Qiz bola</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Biriktiriladigan guruh *</label>
          <select
            className="form-select"
            value={formData.groupName}
            onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
            required
          >
            {liveGroups.length === 0 ? (
              <option value="">Avval guruh yarating</option>
            ) : (
              liveGroups.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name} ({g.ageRange})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Ota-onasi (F.I.Sh) *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Masalan: Otabek Aliyev"
              value={formData.parentName}
              onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Telefon raqami *</label>
            <input
              type="tel"
              className="form-input"
              placeholder="+998 90 123 45 67"
              value={formData.parentPhone}
              onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              required
            />
          </div>
        </div>

        {/* Ota-ona kabineti uchun Login va Parol */}
        <div
          style={{
            padding: 12,
            marginBottom: 14,
            borderRadius: 10,
            background: 'var(--bg-canvas)',
            border: '1.5px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
              🔐 Ota-ona kabinetiga kirish (Login va Parol)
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

          <div className="form-grid-2">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Kirish logini *</label>
              <input
                type="text"
                className="form-input"
                placeholder="masalan: otabek.aliyev"
                value={formData.parentUsername}
                onChange={(e) => setFormData({ ...formData, parentUsername: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Kirish paroli *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: 36 }}
                  placeholder="Kamida 6 ta belgi"
                  value={formData.parentPassword}
                  onChange={(e) => setFormData({ ...formData, parentPassword: e.target.value })}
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
            ℹ️ Ota-ona ushbu <strong>Login</strong> (yoki telefon raqami) hamda parol bilan kabinetga kiradi.
          </span>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">🚨 Allergiyalar (ixtiyoriy)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Masalan: Yong‘oq, Asal"
              value={formData.allergies || ''}
              onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">⚠️ Yoqtirmaydigan ovqatlar (ixtiyoriy)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Masalan: Sutli bo‘tqa, Qovoq"
              value={formData.dislikedFoods || ''}
              onChange={(e) => setFormData({ ...formData, dislikedFoods: e.target.value })}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AddChildModal;
