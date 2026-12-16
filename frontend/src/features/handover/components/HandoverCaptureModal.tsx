import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import { processAvatarFile, AvatarValidationError } from '@/shared/lib/imageProcessor';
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

interface CameraDeviceOption {
  deviceId: string;
  label: string;
}

const RELATION_PRESETS = ['Ota-onasi', 'Bobosi', 'Buvisi', 'Amakisi / Tog‘asi', 'Xolasi / Ammasi', 'Boshqa'];

function isVirtualOrIrCamera(label: string): boolean {
  return /\b(ir|infrared|windows hello|obs|virtual|snap)\b/i.test(label);
}

function captureSquareFromVideo(video: HTMLVideoElement): string {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const side = Math.min(vw, vh);
  const sx = Math.max(0, (vw - side) / 2);
  const sy = Math.max(0, (vh - side) / 2);

  const target = 320;
  const canvas = document.createElement('canvas');
  canvas.width = target;
  canvas.height = target;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas konteksti ochilmadi');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, sx, sy, side, side, 0, 0, target, target);

  const webp = canvas.toDataURL('image/webp', 0.84);
  if (webp.startsWith('data:image/webp')) return webp;
  return canvas.toDataURL('image/jpeg', 0.84);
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
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [hasFrames, setHasFrames] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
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
    setActiveStream(null);
    setHasFrames(false);
  }, []);

  const refreshDevices = useCallback(async (): Promise<CameraDeviceOption[]> => {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const list = await navigator.mediaDevices.enumerateDevices();
    const cams = list
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Kamera ${idx + 1}`,
      }))
      .sort((a, b) => Number(isVirtualOrIrCamera(a.label)) - Number(isVirtualOrIrCamera(b.label)));
    setDevices(cams);
    return cams;
  }, []);

  const startCamera = useCallback(
    async (explicitDeviceId?: string) => {
      setCameraError('');
      setHasFrames(false);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Brauzer jonli kamerani qo‘llamaydi. Pastdagi maydondan rasm faylini tanlang.'
        );
        return;
      }

      try {
        stopCamera();
        let targetId = explicitDeviceId;
        if (!targetId) {
          const preList = await refreshDevices();
          if (preList.length > 0 && preList[0].deviceId) {
            targetId = preList[0].deviceId;
          }
        }

        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const videoConstraints: MediaTrackConstraints | boolean = targetId
          ? { deviceId: { exact: targetId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : isMobile
            ? { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: { ideal: 1280 }, height: { ideal: 720 } };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        streamRef.current = stream;
        setActiveStream(stream);

        const activeTrack = stream.getVideoTracks()[0];
        const activeId = activeTrack?.getSettings()?.deviceId || targetId || '';
        if (activeId) setSelectedDeviceId(activeId);

        await refreshDevices();
      } catch {
        setCameraError(
          'Kameraga ruxsat berilmadi yoki band. Pastdan «Fayldan rasm tanlash» orqali darrov yuklashingiz mumkin.'
        );
      }
    },
    [refreshDevices, stopCamera]
  );

  // Bind stream cleanly AFTER <video> renders in DOM
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream) return;

    video.srcObject = activeStream;
    void video.play().catch(() => undefined);

    const checkFrames = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setHasFrames(true);
        setCameraError('');
      }
    };

    video.addEventListener('loadeddata', checkFrames);
    video.addEventListener('playing', checkFrames);

    const timer = window.setTimeout(() => {
      const track = activeStream.getVideoTracks()[0];
      if (!video.videoWidth || track?.muted) {
        setCameraError(
          'Kamera ulangan, lekin tasvir ko‘rinmayapti (noutbuk kamera pardasi yopiq bo‘lishi yoki boshqa kamera tanlangan bo‘lishi mumkin). Yuqoridan boshqa kamerani tanlang yoki pastdan rasm faylini yuklang.'
        );
      }
    }, 1400);

    return () => {
      video.removeEventListener('loadeddata', checkFrames);
      video.removeEventListener('playing', checkFrames);
      window.clearTimeout(timer);
    };
  }, [activeStream]);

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

  const commitPhotoAndClose = async (nextPhotoUrl: string) => {
    if (!row) return;
    try {
      setIsSubmitting(true);
      await onSavePhoto({
        childId: row.childId,
        pickupId: row.pickupId,
        personName: personName.trim() || row.primaryParentName || 'Ota-onasi',
        relation: relation.trim() || 'Ota-onasi',
        phone: phone.trim(),
        handoverPhotoUrl: nextPhotoUrl,
        handoverNotes: handoverNotes.trim(),
      });
      stopCamera();
      onClose();
    } catch {
      toast.error('Rasmni saqlashda xatolik yuz berdi');
    } finally {
      setIsSubmitting(false);
    }
  };

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.warning('Kamera tasviri kelmayapti — boshqa kamera tanlang yoki fayldan yuklang');
      return;
    }
    try {
      const dataUrl = captureSquareFromVideo(video);
      setHandoverPhotoUrl(dataUrl);
      await commitPhotoAndClose(dataUrl);
    } catch {
      toast.error('Kadrni saqlashda xatolik yuz berdi');
    }
  };

  const handleSelectedFile = async (file: File | undefined | null) => {
    if (!file) return;
    try {
      setIsSubmitting(true);
      const compressed = await processAvatarFile(file);
      setHandoverPhotoUrl(compressed);
      await commitPhotoAndClose(compressed);
    } catch (err) {
      if (err instanceof AvatarValidationError) {
        toast.error(err.message);
      } else {
        toast.error('Rasmni qayta ishlashda xatolik yuz berdi');
      }
      setIsSubmitting(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!row) return null;

  const isCameraActive = Boolean(activeStream);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      title={`📸 Rasm qo‘shish — ${row.childName}`}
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
          {handoverPhotoUrl && !isCameraActive && (
            <Button
              variant="primary"
              type="button"
              disabled={isSubmitting}
              onClick={() => void commitPhotoAndClose(handoverPhotoUrl)}
            >
              {isSubmitting ? 'Saqlanmoqda...' : '✅ Saqlash'}
            </Button>
          )}
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Camera Selector when multiple cameras exist */}
        {devices.length > 1 && isCameraActive && (
          <div className="form-group">
            <label className="form-label">Kamerani tanlang</label>
            <select
              className="form-select"
              value={selectedDeviceId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedDeviceId(nextId);
                void startCamera(nextId);
              }}
            >
              {devices.map((cam) => (
                <option key={cam.deviceId} value={cam.deviceId}>
                  {cam.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Live Camera Video OR Uploaded Telegram-style Circular Preview */}
        {isCameraActive ? (
          <div className="handover-camera-stage">
            <video ref={videoRef} autoPlay playsInline muted className="handover-camera-video" />
          </div>
        ) : handoverPhotoUrl ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              padding: 16,
              borderRadius: 12,
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-light)',
            }}
          >
            <UserAvatar
              fullName={row.childName}
              avatarUrl={handoverPhotoUrl}
              size={112}
              borderColor="#10b981"
            />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#15803d' }}>
              ✓ Yuklangan topshirish fotosi
            </span>
          </div>
        ) : null}

        {cameraError && (
          <div className="alert-box alert-box-warning" style={{ fontSize: 12, padding: '8px 12px' }}>
            {cameraError}
          </div>
        )}

        {/* Camera Action Buttons */}
        <div className="handover-camera-actions">
          {isCameraActive ? (
            <>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isSubmitting || !hasFrames}
                onClick={() => void captureFromVideo()}
              >
                {isSubmitting ? 'Saqlanmoqda...' : '📸 Rasmga olish va Saqlash'}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={stopCamera}>
                Kamerani yopish
              </Button>
            </>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={() => void startCamera()}>
              📷 {handoverPhotoUrl ? 'Kameradan qayta olish' : 'Kamerani yoqish'}
            </Button>
          )}
          {handoverPhotoUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              style={{ color: '#b91c1c', borderColor: '#fecaca' }}
              disabled={isSubmitting}
              onClick={() => void commitPhotoAndClose('')}
            >
              🗑 Rasmni o‘chirish
            </Button>
          )}
        </div>

        {/* Owner-Profile Style Instant Dropzone & File Picker (immediately crops 1:1 circular & saves!) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
            if (isSubmitting) return;
            void handleSelectedFile(e.dataTransfer.files?.[0]);
          }}
          style={{
            border: `2px dashed ${isDragging ? 'var(--brand-primary)' : 'var(--border-light)'}`,
            background: isDragging ? 'var(--brand-soft)' : 'var(--bg-canvas)',
            borderRadius: 12,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Fayldan darrov joylash</strong>
            <div>Tanlanganda darhol dumaloq rasm bo‘lib saqlanadi</div>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            onClick={() => fileInputRef.current?.click()}
          >
            {isSubmitting ? 'Yuklanmoqda...' : '📁 Fayldan yuklash'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => void handleSelectedFile(e.target.files?.[0])}
          />
        </div>

        {/* Receiver & Optional Note */}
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
      </div>
    </Modal>
  );
};
