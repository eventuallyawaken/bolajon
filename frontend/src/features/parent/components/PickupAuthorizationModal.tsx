import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { parentApi } from '../api';
import type { PickupAuthorizationRecord } from '../types';
import { useT } from '@/shared/i18n';

interface PickupAuthorizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  childId: string;
  childName: string;
  onCreated: (record: PickupAuthorizationRecord) => void;
}

const RELATION_OPTIONS = [
  'Bobosi',
  'Buvisi',
  'Amakisi / Tog‘asi',
  'Xolasi / Ammasi',
  'Akasi / Opasi',
  'Enaga / Haydovchi',
  'Boshqa qarindosh',
];

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Yaroqsiz rasm'));
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas xatoligi'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const PickupAuthorizationModal: React.FC<PickupAuthorizationModalProps> = ({
  isOpen,
  onClose,
  childId,
  childName,
  onCreated,
}) => {
  const { t } = useT();
  const [personName, setPersonName] = useState('');
  const [relation, setRelation] = useState('Bobosi');
  const [phone, setPhone] = useState('+998 ');
  const [passportInfo, setPassportInfo] = useState('');
  const [pickupDate, setPickupDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedTime, setExpectedTime] = useState('17:30');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error(t('pickup.invalidImage'));
      return;
    }
    try {
      const compressed = await compressPhoto(file);
      setPhotoUrl(compressed);
    } catch {
      toast.error(t('pickup.invalidImage'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim() || !phone.trim()) {
      toast.warning(t('pickup.fillRequired'));
      return;
    }
    try {
      setIsSubmitting(true);
      const created = await parentApi.createChildPickup(childId, {
        personName: personName.trim(),
        relation,
        phone: phone.trim(),
        passportInfo: passportInfo.trim() || undefined,
        photoUrl: photoUrl || undefined,
        pickupDate,
        expectedTime: expectedTime.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success(t('pickup.createdSuccess'));
      setPersonName('');
      setPhone('+998 ');
      setPassportInfo('');
      setNotes('');
      setPhotoUrl('');
      onCreated(created);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('pickup.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('pickup.modalTitle')} — ${childName}`}
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="pickupAuthForm" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? t('common.loading') : t('pickup.submitBtn')}
          </Button>
        </>
      }
    >
      <form id="pickupAuthForm" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.personName')} *</label>
            <input
              type="text"
              className="form-input"
              placeholder="Masalan: Rahimov Akmal"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.relation')} *</label>
            <select
              className="form-select"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
            >
              {RELATION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.phone')} *</label>
            <input
              type="text"
              className="form-input"
              placeholder="+998 90 123 45 67"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.passport')}</label>
            <input
              type="text"
              className="form-input"
              placeholder="AA 1234567 (ixtiyoriy)"
              value={passportInfo}
              onChange={(e) => setPassportInfo(e.target.value)}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.date')} *</label>
            <input
              type="date"
              className="form-input"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{t('pickup.expectedTime')}</label>
            <input
              type="time"
              className="form-input"
              value={expectedTime}
              onChange={(e) => setExpectedTime(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">{t('pickup.photoLabel')}</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px dashed var(--brand-primary)',
                background: 'var(--brand-soft)',
                color: 'var(--brand-primary)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              📷 {photoUrl ? t('pickup.changePhoto') : t('pickup.uploadPhoto')}
              <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
            </label>
            {photoUrl && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img
                  src={photoUrl}
                  alt="Olib ketuvchi"
                  style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-light)' }}
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  style={{ fontSize: 12, color: 'var(--danger-text)', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">{t('pickup.notes')}</label>
          <input
            type="text"
            className="form-input"
            placeholder="Masalan: Darvozadan qo‘ng‘iroq qiladi"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};
