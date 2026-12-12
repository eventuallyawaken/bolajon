import React, { useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import WebView, { type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebView<Record<string, unknown>>> }
>;
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RefreshCw,
  Maximize2,
  X,
  AlertTriangle,
  Video,
} from 'lucide-react-native';
import { useThemeColors } from '../../../shared/theme/useThemeStore';
import type { CameraItem } from '../types';

interface CameraStreamCardProps {
  camera: CameraItem;
  headerActions?: React.ReactNode;
}

function buildPlayerHtml(url: string, type: CameraItem['streamType']): string {
  const safeUrl = JSON.stringify(url);
  if (type === 'mjpeg') {
    return `<!DOCTYPE html><html><body style="margin:0;background:#090d16;display:flex;align-items:center;justify-content:center;height:100vh;overflow:hidden;"><img src=${safeUrl} style="width:100%;height:100%;object-fit:contain;" onerror="window.ReactNativeWebView&&window.ReactNativeWebView.postMessage('err:MJPEG oqimi ochilmadi')"/></body></html>`;
  }
  if (type === 'iframe') {
    return `<!DOCTYPE html><html><body style="margin:0;background:#090d16;height:100vh;overflow:hidden;"><iframe src=${safeUrl} style="border:0;width:100%;height:100%;" allow="autoplay;fullscreen" allowfullscreen></iframe></body></html>`;
  }
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><script src="https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js"></script></head><body style="margin:0;background:#090d16;display:flex;align-items:center;justify-content:center;height:100vh;overflow:hidden;"><video id="v" autoplay muted playsinline webkit-playsinline style="width:100%;height:100%;object-fit:contain;background:#000;"></video><script>(function(){var v=document.getElementById('v');var u=${safeUrl};var isHls=${type === 'hls'}||u.toLowerCase().indexOf('.m3u8')!==-1;function notify(m){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(m);}if(isHls&&window.Hls&&window.Hls.isSupported()){var h=new window.Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:20});h.loadSource(u);h.attachMedia(v);h.on(window.Hls.Events.MANIFEST_PARSED,function(){v.play().catch(function(){});notify('ok');});h.on(window.Hls.Events.ERROR,function(_,d){if(d&&d.fatal){if(d.type===window.Hls.ErrorTypes.MEDIA_ERROR){h.recoverMediaError();}else{notify('err:Kamera oqimiga ulanib bo‘lmadi');}}});}else{v.src=u;v.addEventListener('loadeddata',function(){v.play().catch(function(){});notify('ok');});v.addEventListener('error',function(){notify('err:Video formati yoki havola noto‘g‘ri');});}window.__togglePlay=function(p){if(p)v.play().catch(function(){});else v.pause();};window.__setMuted=function(m){v.muted=!!m;};})();</script></body></html>`;
}

export const CameraStreamCard: React.FC<CameraStreamCardProps> = ({ camera, headerActions }) => {
  const c = useThemeColors();
  const webRef = useRef<WebView<Record<string, unknown>> | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const isRtsp = camera.streamUrl.trim().toLowerCase().startsWith('rtsp://');
  const html = useMemo(
    () => buildPlayerHtml(camera.streamUrl, camera.streamType),
    [camera.streamUrl, camera.streamType]
  );

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    webRef.current?.injectJavaScript(`window.__togglePlay&&window.__togglePlay(${next});true;`);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    webRef.current?.injectJavaScript(`window.__setMuted&&window.__setMuted(${next});true;`);
  };

  const handleReload = () => {
    setStreamError(null);
    setIsPlaying(true);
    setReloadNonce((n) => n + 1);
  };

  const renderPlayerBox = (tall = false) => {
    if (isRtsp) {
      return (
        <View style={[styles.rtspBox, tall && { flex: 1, aspectRatio: undefined }]}>
          <AlertTriangle size={24} color="#F59E0B" />
          <Text style={styles.rtspText}>
            To‘g‘ridan-to‘g‘ri RTSP oqim mobilda ishlamaydi. MediaMTX HLS (https://.../index.m3u8) havolasini kiriting.
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.videoWrap, tall && { flex: 1, aspectRatio: undefined }]}>
        <NativeWebView
          key={`${camera.id}-${reloadNonce}-${tall ? 'fs' : 'card'}`}
          ref={tall ? undefined : webRef}
          source={{ html }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          mixedContentMode="compatibility"
          originWhitelist={['*']}
          scrollEnabled={false}
          onMessage={(e: WebViewMessageEvent) => {
            const msg = e.nativeEvent.data;
            if (msg.startsWith('err:')) setStreamError(msg.slice(4));
            else if (msg === 'ok') setStreamError(null);
          }}
        />
        {streamError ? (
          <View style={styles.errOverlay}>
            <AlertTriangle size={22} color="#FCA5A5" />
            <Text style={styles.errText}>{streamError}</Text>
            <TouchableOpacity onPress={handleReload} style={styles.retryPill}>
              <Text style={styles.retryText}>Qayta ulash</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderLight }]}>
      <View style={[styles.head, { borderBottomColor: c.borderSubtle }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveTxt}>JONLI</Text>
            </View>
            <Text style={[styles.camName, { color: c.textPrimary }]} numberOfLines={1}>
              {camera.name}
            </Text>
          </View>
          <Text style={[styles.camSub, { color: c.textSecondary }]} numberOfLines={1}>
            {camera.location || 'Kuzatuv kamerasi'} • {camera.groupName || 'Barcha guruhlar'}
          </Text>
        </View>
        {headerActions}
      </View>

      {renderPlayerBox(false)}

      <View style={[styles.controls, { borderTopColor: c.borderSubtle }]}>
        <View style={styles.ctrlGroup}>
          <TouchableOpacity onPress={handleTogglePlay} style={[styles.ctrlBtn, { backgroundColor: c.subtle }]}>
            {isPlaying ? <Pause size={15} color={c.textPrimary} /> : <Play size={15} color={c.textPrimary} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleToggleMute} style={[styles.ctrlBtn, { backgroundColor: c.subtle }]}>
            {isMuted ? <VolumeX size={15} color={c.textPrimary} /> : <Volume2 size={15} color={c.primary} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleReload} style={[styles.ctrlBtn, { backgroundColor: c.subtle }]}>
            <RefreshCw size={15} color={c.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.ctrlGroup}>
          <View style={[styles.typeBadge, { backgroundColor: c.primarySoft }]}>
            <Video size={11} color={c.primaryDark} />
            <Text style={[styles.typeTxt, { color: c.primaryDark }]}>{camera.streamType.toUpperCase()}</Text>
          </View>
          <TouchableOpacity onPress={() => setFullscreen(true)} style={[styles.ctrlBtn, { backgroundColor: c.subtle }]}>
            <Maximize2 size={15} color={c.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={fullscreen} animationType="slide" onRequestClose={() => setFullscreen(false)}>
        <SafeAreaView style={styles.fsRoot}>
          <View style={styles.fsHead}>
            <Text style={styles.fsTitle} numberOfLines={1}>{camera.name}</Text>
            <TouchableOpacity onPress={() => setFullscreen(false)} style={styles.fsClose}>
              <X size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          {renderPlayerBox(true)}
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' },
  liveTxt: { color: '#B91C1C', fontSize: 9.5, fontWeight: '800' },
  camName: { fontSize: 14, fontWeight: '700', flex: 1 },
  camSub: { fontSize: 11.5, marginTop: 3 },
  videoWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#090D16', position: 'relative' },
  webview: { flex: 1, backgroundColor: '#090D16' },
  rtspBox: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#0F172A', padding: 18, alignItems: 'center', justifyContent: 'center', gap: 8 },
  rtspText: { color: '#E2E8F0', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  errOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(9,13,22,0.88)', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 8 },
  errText: { color: '#FECACA', fontSize: 12.5, textAlign: 'center', fontWeight: '600' },
  retryPill: { backgroundColor: '#0D9488', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9, borderTopWidth: 1 },
  ctrlGroup: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  ctrlBtn: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  typeTxt: { fontSize: 10, fontWeight: '800' },
  fsRoot: { flex: 1, backgroundColor: '#090D16' },
  fsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  fsTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', flex: 1, marginRight: 10 },
  fsClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
});
