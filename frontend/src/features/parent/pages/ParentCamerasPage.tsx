import React, { useEffect, useState, useCallback } from 'react';
import { CalendarOff, VideoOff, RefreshCw, Columns2, Square, Video } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { useParentPortal } from '../context/ParentPortalContext';
import { camerasApi } from '@/features/cameras/api';
import type { ParentCamerasResponse } from '@/features/cameras/types';
import { CameraStreamPlayer } from '@/features/cameras/components/CameraStreamPlayer';

export const ParentCamerasPage: React.FC = () => {
  const { activeChild, isLoadingChildren } = useParentPortal();
  const [data, setData] = useState<ParentCamerasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [gridCols, setGridCols] = useState<1 | 2>(2);

  const loadCameras = useCallback(async (childId?: string) => {
    setLoading(true);
    try {
      const res = await camerasApi.getParentCameras(childId);
      setData(res);
    } catch {
      setData({
        status: 'disabled_by_director',
        message: 'Kameralar ma’lumotini yuklab bo‘lmadi',
        camerasEnabled: false,
        hideCamerasOnWeekends: true,
        isWeekend: false,
        cameras: [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoadingChildren) {
      void loadCameras(activeChild?.id);
    }
  }, [activeChild?.id, isLoadingChildren, loadCameras]);

  if (isLoadingChildren || loading) {
    return (
      <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <div className="text-muted">Kameralar yuklanmoqda...</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section className="page-hero">
        <div>
          <h2 className="page-hero-title">📹 Jonli Kameralar</h2>
          <p className="page-hero-sub">
            {activeChild
              ? `${activeChild.fullName} • ${activeChild.groupName}`
              : 'Farzandingiz guruhidagi jonli kuzatuv kameralari'}
          </p>
        </div>

        <div className="page-hero-actions">
          {data?.status === 'available' && data.cameras.length > 0 && (
            <>
              <Button
                type="button"
                size="sm"
                variant={gridCols === 2 ? 'primary' : 'outline'}
                onClick={() => setGridCols(2)}
              >
                <Columns2 size={14} /> 2 ustun
              </Button>
              <Button
                type="button"
                size="sm"
                variant={gridCols === 1 ? 'primary' : 'outline'}
                onClick={() => setGridCols(1)}
              >
                <Square size={14} /> 1 ustun
              </Button>
            </>
          )}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => void loadCameras(activeChild?.id)}
          >
            <RefreshCw size={14} /> Yangilash
          </Button>
        </div>
      </section>

      {data?.status === 'disabled_by_director' ? (
        <div
          className="card"
          style={{
            padding: '52px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <VideoOff size={28} color="var(--text-muted)" />
          </div>
          <h3 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)' }}>
            Kameralar hozircha o‘chirilgan
          </h3>
          <p className="text-muted" style={{ margin: 0, maxWidth: 440, fontSize: 14 }}>
            {data.message || 'Kameralar bosh direktor tomonidan vaqtincha o‘chirilgan'}
          </p>
        </div>
      ) : data?.status === 'weekend' ? (
        <div
          className="card"
          style={{
            padding: '56px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'var(--brand-soft)',
              border: '1px solid var(--brand-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CalendarOff size={30} color="var(--brand-primary)" />
          </div>
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: 'var(--text-primary)' }}>
            Bugun dam olish kuni, kameralar ish kunlarida ko‘rsatiladi
          </h3>
          <p className="text-muted" style={{ margin: 0, maxWidth: 460, fontSize: 13.5 }}>
            Shanba va Yakshanba kunlari ota-onalar uchun jonli kuzatuv translyatsiyasi avtomatik tarzda to‘xtatiladi. Dushanba–Juma kunlari kameralar yana ochiladi.
          </p>
        </div>
      ) : !data || data.cameras.length === 0 ? (
        <div
          className="card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Video size={28} color="var(--text-muted)" />
          <h3 style={{ margin: 0, fontSize: 17, color: 'var(--text-primary)' }}>
            Faol kameralar topilmadi
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: 13.5 }}>
            Hozircha farzandingiz guruhiga yoki umumiy hududga faol kamera ulanmagan.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              gridCols === 1 ? '1fr' : 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: 18,
          }}
        >
          {data.cameras.map((cam) => (
            <CameraStreamPlayer key={cam.id} camera={cam} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ParentCamerasPage;
