import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { toast } from 'react-toastify';
import { Play, Pause, Volume2, VolumeX, RefreshCw, Maximize2, Minimize2, Camera, AlertTriangle } from 'lucide-react';
import type { CameraItem } from '../types';

interface CameraStreamPlayerProps {
  camera: CameraItem;
  headerActions?: React.ReactNode;
}

export const CameraStreamPlayer: React.FC<CameraStreamPlayerProps> = ({
  camera,
  headerActions,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const isRtsp = camera.streamUrl.trim().toLowerCase().startsWith('rtsp://');

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    setStreamError(null);
    const videoEl = videoRef.current;
    if (!videoEl || isRtsp || (camera.streamType !== 'hls' && camera.streamType !== 'video')) {
      return;
    }

    let hls: Hls | null = null;
    let cancelled = false;

    const startPlayback = () => {
      if (cancelled || !isPlaying) return;
      void videoEl.play().catch(() => {
        // Browser may require mute/click before autoplay
      });
    };

    const looksLikeHls =
      camera.streamType === 'hls' || camera.streamUrl.toLowerCase().includes('.m3u8');

    if (looksLikeHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      hls.loadSource(camera.streamUrl);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setStreamError('Tarmoq xatosi: kamera oqimiga ulanib bo‘lmadi');
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && hls) {
          hls.recoverMediaError();
        } else {
          setStreamError('Kamera oqimi uzildi yoki format noto‘g‘ri');
        }
      });
    } else {
      videoEl.src = camera.streamUrl;
      videoEl.addEventListener('loadedmetadata', startPlayback, { once: true });
    }

    return () => {
      cancelled = true;
      if (hls) {
        hls.destroy();
      } else {
        videoEl.removeAttribute('src');
        videoEl.load();
      }
    };
  }, [camera.streamUrl, camera.streamType, reloadNonce, isRtsp]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = isMuted;
  }, [isMuted]);

  const handleTogglePlay = () => {
    const v = videoRef.current;
    if (v && (camera.streamType === 'hls' || camera.streamType === 'video')) {
      if (isPlaying) {
        v.pause();
        setIsPlaying(false);
      } else {
        void v.play().catch(() => undefined);
        setIsPlaying(true);
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReconnect = () => {
    setStreamError(null);
    setIsPlaying(true);
    setReloadNonce((n) => n + 1);
  };

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      toast.info('To‘liq ekran rejimi ushbu brauzerda bloklangan');
    }
  };

  const handleSnapshot = () => {
    const v = videoRef.current;
    if (!v || v.videoWidth === 0 || v.videoHeight === 0) {
      toast.info('Rasmga olish uchun jonli video kadr yuklanishi kerak');
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${camera.name.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}.png`;
      link.click();
      toast.success('Kadr PNG rasm sifatida saqlandi');
    } catch {
      toast.warning('Tashqi CORS cheklovi sababli ushbu oqimdan skrinshot olib bo‘lmadi');
    }
  };

  const mjpegSrc =
    camera.streamUrl + (camera.streamUrl.includes('?') ? '&' : '?') + `_t=${reloadNonce}`;

  return (
    <div
      ref={containerRef}
      style={{
        background: '#0F172A',
        borderRadius: 14,
        border: '1px solid #1E293B',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Camera Header */}
      <div
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: 'rgba(15, 23, 42, 0.96)',
          borderBottom: '1px solid #1E293B',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 10.5,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 9999,
                background:
                  streamError || isRtsp
                    ? 'rgba(239, 68, 68, 0.2)'
                    : isPlaying
                      ? 'rgba(16, 185, 129, 0.2)'
                      : 'rgba(245, 158, 11, 0.2)',
                color:
                  streamError || isRtsp ? '#FCA5A5' : isPlaying ? '#34D399' : '#FCD34D',
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: streamError || isRtsp ? '#EF4444' : isPlaying ? '#10B981' : '#F59E0B',
                }}
              />
              {isRtsp ? 'RTSP' : streamError ? 'OFLAYN' : isPlaying ? 'JONLI' : 'PAUZA'}
            </span>
            <span style={{ color: '#F8FAFC', fontWeight: 700, fontSize: 13.5 }}>
              {camera.name}
            </span>
            {camera.groupName && (
              <span
                style={{
                  fontSize: 11,
                  padding: '2px 7px',
                  borderRadius: 6,
                  background: 'rgba(20, 184, 166, 0.16)',
                  color: '#5EEAD4',
                  fontWeight: 600,
                }}
              >
                {camera.groupName}
              </span>
            )}
          </div>
          {camera.location && (
            <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{camera.location}</div>
          )}
        </div>
        {headerActions}
      </div>

      {/* Video / Stream Viewport */}
      <div
        style={{
          position: 'relative',
          aspectRatio: '16 / 9',
          background: '#020617',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isRtsp ? (
          <div style={{ padding: 20, textAlign: 'center', maxWidth: 420, color: '#CBD5E1' }}>
            <AlertTriangle size={28} color="#F59E0B" style={{ margin: '0 auto 8px' }} />
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#F8FAFC', marginBottom: 6 }}>
              RTSP havola brauzerda to‘g‘ridan-to‘g‘ri ochilmaydi
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: '#94A3B8' }}>
              Veb-player ishlashi uchun kamerangizni <strong>MediaMTX</strong> yoki{' '}
              <strong>go2rtc</strong> orqali <strong>HLS (.m3u8)</strong>, <strong>MJPEG</strong> yoki{' '}
              <strong>WebRTC iframe</strong> URL ga o‘tkazing.
            </div>
          </div>
        ) : !isPlaying && (camera.streamType === 'mjpeg' || camera.streamType === 'iframe') ? (
          <div style={{ color: '#94A3B8', fontSize: 13, fontWeight: 600 }}>
            Oqim pauza holatida — davom ettirish uchun ▶ bosing
          </div>
        ) : camera.streamType === 'iframe' ? (
          <iframe
            key={reloadNonce}
            src={camera.streamUrl}
            title={camera.name}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        ) : camera.streamType === 'mjpeg' ? (
          <img
            key={reloadNonce}
            src={mjpegSrc}
            alt={camera.name}
            onError={() => setStreamError('MJPEG rasm oqimini yuklab bo‘lmadi')}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted={isMuted}
            onError={() => setStreamError('Video oqimini ijro etib bo‘lmadi')}
            style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
          />
        )}

        {streamError && !isRtsp && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.86)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              textAlign: 'center',
              gap: 10,
            }}
          >
            <AlertTriangle size={26} color="#EF4444" />
            <div style={{ color: '#F8FAFC', fontSize: 13, fontWeight: 600 }}>{streamError}</div>
            <button
              type="button"
              onClick={handleReconnect}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: '#0D9488',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Qayta ulanish
            </button>
          </div>
        )}
      </div>

      {/* Player Controls Bar */}
      <div
        style={{
          padding: '8px 12px',
          background: '#0F172A',
          borderTop: '1px solid #1E293B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <PlayerControlBtn
            title={isPlaying ? 'Pauza' : 'Ijro etish'}
            onClick={handleTogglePlay}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </PlayerControlBtn>

          {(camera.streamType === 'hls' || camera.streamType === 'video') && (
            <PlayerControlBtn
              title={isMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              onClick={() => setIsMuted((m) => !m)}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </PlayerControlBtn>
          )}

          <PlayerControlBtn title="Oqimni yangilash" onClick={handleReconnect}>
            <RefreshCw size={15} />
          </PlayerControlBtn>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {(camera.streamType === 'hls' || camera.streamType === 'video') && (
            <PlayerControlBtn title="Rasmga olish (Snapshot)" onClick={handleSnapshot}>
              <Camera size={15} />
            </PlayerControlBtn>
          )}

          <PlayerControlBtn
            title={isFullscreen ? 'Kichik ekran' : 'To‘liq ekran'}
            onClick={handleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </PlayerControlBtn>
        </div>
      </div>
    </div>
  );
};

const PlayerControlBtn: React.FC<{
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, onClick, children }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    style={{
      width: 32,
      height: 32,
      borderRadius: 8,
      border: '1px solid #334155',
      background: '#1E293B',
      color: '#E2E8F0',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    }}
  >
    {children}
  </button>
);
