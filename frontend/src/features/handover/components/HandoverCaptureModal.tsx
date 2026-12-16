import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import type { HandoverChildItem, HandoverPickupRecord } from '../types';

interface HandoverCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  child: HandoverChildItem | null;
  activeNotice?: HandoverPickupRecord | null;
  editRecord?: HandoverPickupRecord | null;
  onSubmit: (payload: {
    personName: string;
    relation: string;
    phone: string;
    handoverPhotoUrl?: string;
    handoverNotes?: string;
  }) => Promise<void>;
}

const RELATION_PRESETS = ['Ota-onasi', 'Bobosi', 'Buvisi', 'Amakisi / Tog‘asi', 'Xolasi / Ammasi', 'Boshqa'];
const NOTE_PRESETS = [
  'Sog‘-salomat topshirildi',
  'Ota-onasi o‘zi olib ketdi',
  'Sumka va buyumlari berildi',
  'Dorilari va kundalik tavsiya yetkazildi',
];

function compressImageDataUrl(source: CanvasImageSource, width: number, height: number): string {
  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(width || 1, height || 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas konteksti ochilmadi');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
}

async function compressFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Yaroqsiz rasm'));
      img.onload = () => {
        try {
          resolve(compressImageDataUrl(img, img.width, img.height));
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const HandoverCaptureModal: React.FC<HandoverCaptureModalProps> = ({
  isOpen,
  onClose,
  child,
  activeNotice,
  editRecord,
  onSubmit,
}) => {
  const isEditMode = Boolean(editRecord);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [personName, setPersonName] = useState('');
  const [relation, setRelation] = useState('Ota-onasi');
  const [phone, setPhone] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [handoverPhotoUrl, setHandoverPhotoUrl] = useState('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    if (!isOpen || !child) {
      stopCamera();
      return;
    }

    setCameraError('');
    if (editRecord) {
      setPersonName(editRecord.personName);
      setRelation(editRecord.relation || 'Ota-onasi');
      setPhone(editRecord.phone || '');
      setHandoverNotes(editRecord.handoverNotes || '');
      setHandoverPhotoUrl(editRecord.handoverPhotoUrl || '');
    } else if (activeNotice) {
      setPersonName(activeNotice.personName);
      setRelation(activeNotice.relation || 'Ota-onasi');
      setPhone(activeNotice.phone || '');
      setHandoverNotes('');
      setHandoverPhotoUrl('');
    } else {
      setPersonName(child.primaryParentName || '');
      setRelation('Ota-onasi');
      setPhone(child.primaryParentPhone || '');
      setHandoverNotes('');
      setHandoverPhotoUrl('');
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, child, activeNotice, editRecord]);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Brauzer jonli kamerani qo‘llab-quvvatlamaydi — pastdagi fayl/kamera tugmasidan foydalaning.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraError('Kameraga ruxsat berilmadi yoki kamera topilmadi. «Kameradan / Fayldan tanlash» tugmasi orqali rasm yuklashingiz mumkin.');
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.warning('Kamera tasviri hali tayyor emas');
      return;
    }
    try {
      const dataUrl = compressImageDataUrl(video, video.videoWidth, video.videoHeight);
      setHandoverPhotoUrl(dataUrl);
      stopCamera();
    } catch {
      toast.error('Kadrni saqlashda xatolik yuz berdi');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Faqat JPG, PNG yoki WebP rasm tanlang');
      return;
    }
    try {
      const compressed = await compressFileToDataUrl(file);
      setHandoverPhotoUrl(compressed);
      stopCamera();
    } catch {
      toast.error('Rasmni siqishda xatolik yuz berdi');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditMode && personName.trim().length < 2) {
      toast.warning('Olib ketuvchining ismi familiyasini kiriting');
      return;
    }
    try {
      setIsSubmitting(true);
      await onSubmit({
        personName: personName.trim(),
        relation: relation.trim() || 'Ota-onasi',
        phone: phone.trim(),
        handoverPhotoUrl: handoverPhotoUrl || undefined,
        handoverNotes: handoverNotes.trim() || undefined,
      });
      stopCamera();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!child) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      title={isEditMode ? `Topshirish izohi va foto — ${child.childName}` : `Bolani topshirish — ${child.childName}`}
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            disabled={isSubmitting}
          >
            Bekor qilish
          </Button>
          <Button variant="primary" type="submit" form="handover-capture-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saqlanmoqda...' : isEditMode ? '💾 Izoh va fotoni saqlash' : '✅ Topshirish va Saqlash'}
          </Button>
        </>
      }
    >
      <form id="handover-capture-form" onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Parent pickup notice preview if exists */}
        {activeNotice && activeNotice.hasParentNotice && (
          <div className="handover-notice-box">
            <div className="handover-notice-title">
              <span>📩 Ota-ona yuborgan olib ketish eslatmasi</span>
              {activeNotice.expectedTime && <span>🕒 {activeNotice.expectedTime}</span>}
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {activeNotice.parentPhotoUrl && (
                <img
                  src={activeNotice.parentPhotoUrl}
                  alt={activeNotice.personName}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
              )}
              <div style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                <div>
                  <strong>{activeNotice.personName}</strong> ({activeNotice.relation})
                </div>
                {activeNotice.phone && <div className="text-muted">📞 {activeNotice.phone}</div>}
                {activeNotice.passportInfo && <div className="text-muted">🪪 Pasport: {activeNotice.passportInfo}</div>}
                {activeNotice.parentNotes && <div style={{ marginTop: 2 }}>📝 {activeNotice.parentNotes}</div>}
              </div>
            </div>
          </div>
        )}

        {/* Who is picking up */}
        {!isEditMode && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Kim olib ketmoqda (F.I.Sh.) *</label>
              <input
                type="text"
                className="form-control"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Masalan: Rahimov Alisher"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Qarindoshligi</label>
              <select className="form-control" value={relation} onChange={(e) => setRelation(e.target.value)}>
                {RELATION_PRESETS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
                {!RELATION_PRESETS.includes(relation) && <option value={relation}>{relation}</option>}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Telefon raqami (ixtiyoriy)</label>
              <input
                type="text"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 ..."
              />
            </div>
          </div>
        )}

        {/* Optional Camera / Photo Capture */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              Topshirish fotosi <span className="text-muted" style={{ fontWeight: 500 }}>(ixtiyoriy)</span>
            </label>
            {handoverPhotoUrl && (
              <button
                type="button"
                className="handover-chip-btn"
                style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}
                onClick={() => setHandoverPhotoUrl('')}
              >
                Rasmni o‘chirish
              </button>
            )}
          </div>

          {(isCameraOpen || handoverPhotoUrl) && (
            <div className="handover-camera-stage">
              {isCameraOpen ? (
                <video ref={videoRef} autoPlay playsInline muted className="handover-camera-video" />
              ) : (
                <img src={handoverPhotoUrl} alt="Topshirish fotosi" className="handover-camera-preview" />
              )}
            </div>
          )}

          {cameraError && (
            <div className="alert-box alert-box-warning" style={{ fontSize: 12, padding: '8px 12px' }}>
              {cameraError}
            </div>
          )}

          <div className="handover-camera-actions">
            {isCameraOpen ? (
              <>
                <Button type="button" variant="primary" size="sm" onClick={captureFromVideo}>
                  📸 Rasmga olish (Muhrlash)
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={stopCamera}>
                  Kamerani yopish
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="secondary" size="sm" onClick={() => void startCamera()}>
                  📷 {handoverPhotoUrl ? 'Kameradan qayta olish' : 'Kamerani yoqish'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  📁 Kamera / Fayldan yuklash
                </Button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => void handleFileChange(e)}
            />
          </div>
        </div>

        {/* Notes */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Topshirish izohi (ixtiyoriy)</label>
          <textarea
            className="form-control"
            rows={2}
            value={handoverNotes}
            onChange={(e) => setHandoverNotes(e.target.value)}
            placeholder="Masalan: Sog‘-salomat bobosiga topshirildi, sumkasida kiyimlari bor..."
          />
          <div className="handover-quick-chips" style={{ marginTop: 8 }}>
            {NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="handover-chip-btn"
                onClick={() =>
                  setHandoverNotes((prev) =>
                    prev.trim() ? `${prev.trim()}. ${preset}` : preset
                  )
                }
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
};
