import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { parentApi } from '../api';
import type { ParentChild } from '../types';
import { useT } from '@/shared/i18n';

interface FoodPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  child: ParentChild;
  onSaved: () => Promise<void> | void;
}

const COMMON_DISLIKE_CHIPS = [
  'Sutli bo‘tqa',
  'Qovoq',
  'Baliq',
  'Piyoz',
  'Tuxum',
  'Smetana / Qaymoq',
  'Lavlagi',
  'Sabzi',
  'Tvorog',
  'Tovuq',
];

function splitTags(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const FoodPreferencesModal: React.FC<FoodPreferencesModalProps> = ({
  isOpen,
  onClose,
  child,
  onSaved,
}) => {
  const { t } = useT();
  const [allergiesText, setAllergiesText] = useState('');
  const [dislikedText, setDislikedText] = useState('');
  const [foodNote, setFoodNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setAllergiesText((child.allergies || []).join(', '));
    setDislikedText((child.dislikedFoods || []).join(', '));
    setFoodNote(child.foodNote || '');
  }, [isOpen, child]);

  const toggleChip = (item: string) => {
    const current = splitTags(dislikedText);
    const exists = current.some((x) => x.toLowerCase() === item.toLowerCase());
    const next = exists
      ? current.filter((x) => x.toLowerCase() !== item.toLowerCase())
      : [...current, item];
    setDislikedText(next.join(', '));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await parentApi.updateChildPreferences(child.id, {
        allergies: allergiesText.trim(),
        dislikedFoods: dislikedText.trim(),
        foodNote: foodNote.trim(),
      });
      toast.success(t('parent.foodPrefsSaved'));
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('parent.foodPrefsError'));
    } finally {
      setIsSaving(false);
    }
  };

  const selectedChips = new Set(splitTags(dislikedText).map((s) => s.toLowerCase()));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('parent.foodPrefsTitle')} — ${child.fullName}`}
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="foodPrefsForm" variant="primary" disabled={isSaving}>
            {isSaving ? t('common.loading') : t('common.save')}
          </Button>
        </>
      }
    >
      <form id="foodPrefsForm" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ color: '#b91c1c' }}>
            🚨 {t('parent.allergiesInputLabel')}
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="Masalan: Yong‘oq, Asal, Sitrus mevalar"
            value={allergiesText}
            onChange={(e) => setAllergiesText(e.target.value)}
          />
          <small className="text-muted" style={{ fontSize: 11.5 }}>
            {t('parent.allergiesInputHint')}
          </small>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ color: '#b45309' }}>
            ⚠️ {t('parent.dislikedInputLabel')}
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="Masalan: Sutli bo‘tqa, Qovoq, Baliq"
            value={dislikedText}
            onChange={(e) => setDislikedText(e.target.value)}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {COMMON_DISLIKE_CHIPS.map((chip) => {
              const active = selectedChips.has(chip.toLowerCase());
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => toggleChip(chip)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 9999,
                    border: active ? '1px solid #d97706' : '1px solid var(--border-light)',
                    background: active ? '#fef3c7' : 'var(--bg-canvas)',
                    color: active ? '#b45309' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {active ? `✓ ${chip}` : `+ ${chip}`}
                </button>
              );
            })}
          </div>
          <small className="text-muted" style={{ fontSize: 11.5, display: 'block', marginTop: 6 }}>
            {t('parent.dislikedInputHint')}
          </small>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">📝 {t('parent.foodNoteLabel')}</label>
          <textarea
            className="form-input"
            rows={2}
            placeholder="Masalan: Choyni iliq ichadi, sho‘rvada piyoz yemaydi..."
            value={foodNote}
            onChange={(e) => setFoodNote(e.target.value)}
            style={{ resize: 'vertical' }}
          />
        </div>
      </form>
    </Modal>
  );
};
