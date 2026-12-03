import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { telegramApi, type TelegramStatusResponse } from '@/features/settings/telegramApi';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { useT } from '@/shared/i18n';

interface TelegramConnectCardProps {
  compact?: boolean;
}

export const TelegramConnectCard: React.FC<TelegramConnectCardProps> = ({ compact = false }) => {
  const { t } = useT();
  const [status, setStatus] = useState<TelegramStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await telegramApi.getStatus();
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleTest = async () => {
    try {
      setIsTesting(true);
      const res = await telegramApi.sendTestMessage();
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.warning(res.message);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('telegram.testError'));
    } finally {
      setIsTesting(false);
    }
  };

  const handleUnlink = async () => {
    if (!window.confirm(t('telegram.unlinkConfirm'))) return;
    try {
      await telegramApi.unlink();
      toast.info(t('telegram.unlinked'));
      await loadStatus();
    } catch {
      toast.error(t('telegram.testError'));
    }
  };

  const botUsername = status?.botUsername || 'furqat_kindergartenbot';
  const openHref = status?.deepLink || `https://t.me/${botUsername}`;

  return (
    <div
      className="card"
      style={{
        padding: compact ? 18 : 22,
        border: '1.5px solid #bae6fd',
        background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.06) 0%, var(--bg-surface) 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-full)',
              background: '#0284c7',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              flexShrink: 0,
            }}
          >
            ✈️
          </span>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('telegram.cardTitle')} (@{botUsername})
            </div>
            <div className="text-muted" style={{ fontSize: 12.5 }}>
              {t('telegram.smsFallbackNote')}
            </div>
          </div>
        </div>

        {!isLoading && (
          <Badge variant={status?.isConnected ? 'success' : 'warning'}>
            {status?.isConnected ? t('telegram.connected') : t('telegram.notConnected')}
          </Badge>
        )}
      </div>

      <div
        style={{
          fontSize: 13,
          color: 'var(--text-secondary)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-light)',
          borderRadius: 10,
          padding: '10px 14px',
          lineHeight: 1.5,
        }}
      >
        {t('telegram.startInstruction')}
      </div>

      {status?.stats && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5 }}>
          <Badge variant="default">
            👨‍👩‍👧 {t('telegram.connectedParents')}: {status.stats.connectedParents} / {status.stats.totalParents}
          </Badge>
          <Badge variant="default">
            👩‍🏫 {t('telegram.connectedStaff')}: {status.stats.connectedStaff} / {status.stats.totalStaff}
          </Badge>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <a
          href={openHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-sm"
          style={{ textDecoration: 'none', background: '#0284c7', borderColor: '#0284c7' }}
        >
          {t('telegram.openBotBtn')}
        </a>

        <Button type="button" variant="outline" size="sm" onClick={() => void loadStatus()} disabled={isLoading}>
          🔄 {t('telegram.refreshBtn')}
        </Button>

        {status?.isConnected && (
          <>
            <Button type="button" variant="secondary" size="sm" onClick={handleTest} disabled={isTesting}>
              {isTesting ? t('common.loading') : `📨 ${t('telegram.testBtn')}`}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUnlink}
              style={{ color: 'var(--danger-text)', borderColor: '#fca5a5' }}
            >
              {t('telegram.unlinkBtn')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
