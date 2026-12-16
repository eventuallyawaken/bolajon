import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import type { HandoverRowState } from '../types';

interface HandoverCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  row: HandoverRowState | null;
  onSavePhoto: (payload: {
    childId: string;
    pickupId?: string;
    personName: string;
    relation: string;
    phone: string;
    handoverPhotoUrl: string;
    handoverNotes: string;
  }) => Promise<void>;
}

const RELATION_PRESETS = ['Ota-onasi', 'Bobosi', 'Buvisi', 'Amakisi / Tog‘asi', 'Xolasi / Ammasi', 'Boshqa'];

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
  row,
  onSavePhoto,
}) => {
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

  const stopCamera = useCallback(() => {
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
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Brauzer jonli kamerani qo‘llamaydi — pastdagi «Fayl / Kameradan tanlash» tugmasidan foydalaning.');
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
      setCameraError('Kameraga ruxsat berilmadi yoki kamera ulanmagan. Fayldan rasm yuklashingiz mumkin.');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!isOpen || !row) {
      stopCamera();
      return;
    }

    setCameraError('');
    setPersonName(row.hasParentNotice ? row.noticePersonName : row.primaryParentName);
    setRelation(row.hasParentNotice ? row.noticeRelation || 'Ota-onasi' : 'Ota-onasi');
    setPhone(row.hasParentNotice ? row.noticePhone : row.primaryParentPhone);
    setHandoverNotes(row.handoverNotes || '');
    setHandoverPhotoUrl(row.handoverPhotoUrl || '');

    if (!row.handoverPhotoUrl) {
      void startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, row, startCamera, stopCamera]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!row) return;
    try {
      setIsSubmitting(true);
      await onSavePhoto({
        childId: row.childId,
        pickupId: row.pickupId,
        personName: personName.trim() || row.primaryParentName || 'Ota-onasi',
        relation: relation.trim() || 'Ota-onasi',
        phone: phone.trim(),
        handoverPhotoUrl,
        handoverNotes: handoverNotes.trim(),
      });
      stopCamera();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!row) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      title={`📸 Rasmga olish — ${row.childName}`}
      size="md"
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
            Yopish
          </Button>
          <Button variant="primary" type="submit" form="handover-photo-form" disabled={isSubmitting}>
            {isSubmitting ? 'Saqlanmoqda...' : '✅ Saqlash'}
          </Button>
        </>
      }
    >
      <form id="handover-photo-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Camera or Preview Stage */}
        <div className="handover-camera-stage">
          {isCameraOpen ? (
            <video ref={videoRef} autoPlay playsInline muted className="handover-camera-video" />
          ) : handoverPhotoUrl ? (
            <img src={handoverPhotoUrl} alt={row.childName} className="handover-camera-preview" />
          ) : (
            <div style={{ color: '#94a3b8', fontSize: 13, padding: 24, textAlign: 'center' }}>
              Kamera ishga tushmoqda yoki pastdan rasm tanlang
            </div>
          )}
        </div>

        {cameraError && (
          <div className="alert-box alert-box-warning" style={{ fontSize: 12, padding: '8px 12px' }}>
            {cameraError}
          </div>
        )}

        <div className="handover-camera-actions">
          {isCameraOpen ? (
            <>
              <Button type="button" variant="primary" size="sm" onClick={captureFromVideo}>
                📸 Rasmga olish
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={stopCamera}>
                To‘xtatish
              </Button>
            </>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={() => void startCamera()}>
              📷 {handoverPhotoUrl ? 'Qayta rasmga olish' : 'Kamerani yoqish'}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            📁 Fayldan yuklash
          </Button>
          {handoverPhotoUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              style={{ color: '#b91c1c', borderColor: '#fecaca' }}
              onClick={() => setHandoverPhotoUrl('')}
            >
              🗑 O‘chirish
            </Button>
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

        {/* Receiver details (clean form-input & form-select matching project styles) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="form-group">
            <label className="form-label">Olib ketuvchi</label>
            <input
              type="text"
              className="form-input"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="F.I.Sh."
            />
          </div>
          <div className="form-group">
            <label className="form-label">Qarindoshligi</label>
            <select className="form-select" value={relation} onChange={(e) => setRelation(e.target.value)}>
              {RELATION_PRESETS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
              {!RELATION_PRESETS.includes(relation) && <option value={relation}>{relation}</option>}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Izoh (ixtiyoriy)</label>
          <input
            type="text"
            className="form-input"
            value={handoverNotes}
            onChange={(e) => setHandoverNotes(e.target.value)}
            placeholder="Masalan: Sog‘-salomat bobosiga topshirildi..."
          />
        </div>
      </form>
    </Modal>
  );
};
