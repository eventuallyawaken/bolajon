import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import type { KindergartenSettings } from '../types';
import { settingsApi } from '../api';
import type { BranchItem, CreateBranchInput } from '@/features/branches/types';
import { branchesApi } from '@/features/branches/api';
import { BranchesSettingsSection } from '../components/BranchesSettingsSection';
import { UserProfileSettingsSection } from '../components/UserProfileSettingsSection';
import { CamerasSettingsSection } from '@/features/cameras/components/CamerasSettingsSection';
import { CreateBranchModal } from '@/features/branches/components/CreateBranchModal';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { Button } from '@/shared/ui/Button';
import { useT } from '@/shared/i18n';
import { telegramApi } from '../telegramApi';

export const SettingsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { t } = useT();
  const [settings, setSettings] = useState<KindergartenSettings | null>(null);
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const isDirectorOrAdmin = Boolean(
    user?.role && ['direktor', 'director'].includes(user.role.toLowerCase())
  );

  useEffect(() => {
    if (!isDirectorOrAdmin) {
      setIsLoading(false);
      return;
    }
    Promise.all([settingsApi.getSettings(), branchesApi.getBranches()]).then(
      ([settingsData, branchesData]) => {
        setSettings(settingsData);
        setBranches(branchesData);
        setIsLoading(false);
      }
    );
  }, [isDirectorOrAdmin]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await settingsApi.updateSettings(settings);
    toast.success('Bog‘cha asosiy sozlamalari muvaffaqiyatli saqlandi!');
  };

  const handleCreateBranch = async (input: CreateBranchInput) => {
    const created = await branchesApi.createBranch(input);
    setBranches((prev) => [...prev, created]);
    setIsBranchModalOpen(false);
    toast.success(`"${created.name}" filiali muvaffaqiyatli qo‘shildi!`);
  };

  const handleDeleteBranch = async (id: string, name: string) => {
    if (!window.confirm(`"${name}" filialini o‘chirishni tasdiqlaysizmi?`)) return;
    await branchesApi.deleteBranch(id);
    setBranches((prev) => prev.filter((b) => b.id !== id));
    toast.warn(`"${name}" filiali o‘chirildi.`);
  };

  if (isLoading && isDirectorOrAdmin && !settings) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="text-muted">{t('settings.loading')}</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* 1. Har bitta profil egasi uchun shaxsiy profil va login/parol sozlamalari */}
      <UserProfileSettingsSection />

      {/* 2. Bog‘cha asosiy sozlamalari (Faqat rahbar/direktor uchun) */}
      {isDirectorOrAdmin && settings && (
        <>
          <div className="card" style={{ padding: '18px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  🏢 {t('settings.orgTitle')}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsBranchModalOpen(true)}
                >
                  {t('branches.add')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={(e) => handleSaveSettings(e)}
                >
                  {t('settings.saveBtn')}
                </Button>
              </div>
            </div>
          </div>

          {/* 3 Main Settings Cards */}
          <form onSubmit={handleSaveSettings}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20 }}>
              {/* Tashkilot rekvizitlari */}
              <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  🏢 Tashkilot ma’lumotlari
                </h3>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Bog‘cha (Tashkilot) nomi
                  </label>
                  <input
                    type="text"
                    className="branch-select"
                    style={{ width: '100%', height: 40 }}
                    value={settings.orgName}
                    onChange={(e) => setSettings({ ...settings, orgName: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      STIR (INN)
                    </label>
                    <input
                      type="text"
                      className="branch-select"
                      style={{ width: '100%', height: 40 }}
                      value={settings.stir}
                      onChange={(e) => setSettings({ ...settings, stir: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      Rahbar (Direktor)
                    </label>
                    <input
                      type="text"
                      className="branch-select"
                      style={{ width: '100%', height: 40 }}
                      value={settings.directorName}
                      onChange={(e) => setSettings({ ...settings, directorName: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Bog‘cha manzili
                  </label>
                  <input
                    type="text"
                    className="branch-select"
                    style={{ width: '100%', height: 40 }}
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  />
                </div>
              </div>

              {/* Bank va To'lov sozlamalari */}
              <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  💳 Bank rekvizitlari va Tarif
                </h3>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Oylik bog‘cha to‘lovi (bola boshiga so‘mda)
                  </label>
                  <input
                    type="number"
                    className="branch-select"
                    style={{ width: '100%', height: 40 }}
                    value={settings.monthlyFee}
                    onChange={(e) => setSettings({ ...settings, monthlyFee: Number(e.target.value) })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Hisob raqam (20 xonali)
                  </label>
                  <input
                    type="text"
                    className="branch-select"
                    style={{ width: '100%', height: 40 }}
                    value={settings.bankAccount}
                    onChange={(e) => setSettings({ ...settings, bankAccount: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      MFO
                    </label>
                    <input
                      type="text"
                      className="branch-select"
                      style={{ width: '100%', height: 40 }}
                      value={settings.mfo}
                      onChange={(e) => setSettings({ ...settings, mfo: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      Xizmat ko‘rsatuvchi bank
                    </label>
                    <input
                      type="text"
                      className="branch-select"
                      style={{ width: '100%', height: 40 }}
                      value={settings.bankName}
                      onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Xabarnomalar, SMS o‘rniga Telegram Bot va Tibbiy nazorat */}
              <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    🔔 {t('settings.messagingTitle')}
                  </h3>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      background: '#e0f2fe',
                      color: '#0369a1',
                    }}
                  >
                    ✈️ SMS shlyuzsiz: @{settings.telegramBotUsername || 'furqat_kindergartenbot'}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    lineHeight: 1.45,
                  }}
                >
                  {t('settings.telegramSmsFallbackDesc')}
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={settings.telegramBotEnabled}
                    onChange={(e) => setSettings({ ...settings, telegramBotEnabled: e.target.checked })}
                  />
                  {t('settings.telegramEnabledToggle')}
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={settings.smsNotificationsEnabled}
                    onChange={(e) => setSettings({ ...settings, smsNotificationsEnabled: e.target.checked })}
                  />
                  {t('settings.dailyArrivalAlertToggle')}
                </label>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                    <input
                      type="checkbox"
                      checked={settings.autoRemindDebtors}
                      onChange={(e) => setSettings({ ...settings, autoRemindDebtors: e.target.checked })}
                    />
                    {t('settings.debtReminderToggle')}
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="text-muted" style={{ fontSize: 12 }}>{t('settings.debtReminderDayLabel')}:</span>
                    <input
                      type="number"
                      min={1}
                      max={28}
                      className="branch-select tabular-nums"
                      style={{ width: 68, height: 32 }}
                      value={settings.debtReminderDayOfMonth}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          debtReminderDayOfMonth: Math.max(1, Math.min(28, Number(e.target.value) || 5)),
                        })
                      }
                    />
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={settings.parentDailyReportEnabled}
                    onChange={(e) => setSettings({ ...settings, parentDailyReportEnabled: e.target.checked })}
                  />
                  {t('settings.parentEveningReportToggle')}
                </label>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                    <input
                      type="checkbox"
                      checked={settings.directorDailySummaryEnabled}
                      onChange={(e) => setSettings({ ...settings, directorDailySummaryEnabled: e.target.checked })}
                    />
                    {t('settings.directorSummaryToggle')}
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const res = await telegramApi.sendDirectorSummary();
                        toast.success(res.message);
                      } catch {
                        toast.error('Svodka yuborishda xatolik');
                      }
                    }}
                  >
                    📊 {t('settings.sendDirectorSummaryNow')}
                  </Button>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={settings.morningCheckStrict}
                    onChange={(e) => setSettings({ ...settings, morningCheckStrict: e.target.checked })}
                  />
                  Ertalabki tibbiy nazorat (harorat 37.2°C dan oshsa ogohlantirish)
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={settings.autoInvoiceOnFirstDay}
                    onChange={(e) => setSettings({ ...settings, autoInvoiceOnFirstDay: e.target.checked })}
                  />
                  {t('settings.autoInvoiceToggle')}
                </label>

                {/* Kasallik / sababli kunlarni qayta hisoblash (Pereraschyot) ON/OFF tugmasi */}
                <div
                  style={{
                    marginTop: 6,
                    padding: 14,
                    borderRadius: 12,
                    border: `1.5px solid ${settings.sickDayDeductionEnabled ? 'var(--brand-primary)' : 'var(--border-light)'}`,
                    background: settings.sickDayDeductionEnabled ? 'var(--brand-soft)' : 'var(--bg-canvas)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {t('settings.sickDeductionTitle')}
                      </div>
                      <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                        {t('settings.sickDeductionDesc')}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.sickDayDeductionEnabled}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          sickDayDeductionEnabled: !settings.sickDayDeductionEnabled,
                        })
                      }
                      style={{
                        padding: '6px 14px',
                        borderRadius: 9999,
                        border: 'none',
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: 'pointer',
                        flexShrink: 0,
                        background: settings.sickDayDeductionEnabled ? 'var(--brand-primary)' : '#cbd5e1',
                        color: settings.sickDayDeductionEnabled ? '#ffffff' : '#334155',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {settings.sickDayDeductionEnabled ? t('settings.toggleOn') : t('settings.toggleOff')}
                    </button>
                  </div>

                  {settings.sickDayDeductionEnabled && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="sickDayDeductionMode"
                          checked={settings.sickDayDeductionMode === 'auto_daily'}
                          onChange={() =>
                            setSettings({ ...settings, sickDayDeductionMode: 'auto_daily' })
                          }
                        />
                        {t('settings.modeAutoDaily')}
                      </label>

                      {settings.sickDayDeductionMode === 'auto_daily' && (
                        <div style={{ paddingLeft: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {t('settings.workDaysLabel')}
                          </label>
                          <input
                            type="number"
                            min={15}
                            max={31}
                            className="branch-select tabular-nums"
                            style={{ width: 90, height: 34 }}
                            value={settings.billingWorkDaysPerMonth}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                billingWorkDaysPerMonth: Math.max(15, Math.min(31, Number(e.target.value) || 22)),
                              })
                            }
                          />
                        </div>
                      )}

                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="sickDayDeductionMode"
                          checked={settings.sickDayDeductionMode === 'fixed_amount'}
                          onChange={() =>
                            setSettings({ ...settings, sickDayDeductionMode: 'fixed_amount' })
                          }
                        />
                        {t('settings.modeFixedAmount')}
                      </label>

                      {settings.sickDayDeductionMode === 'fixed_amount' && (
                        <div style={{ paddingLeft: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {t('settings.fixedAmountLabel')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            className="branch-select tabular-nums"
                            style={{ width: 150, height: 34 }}
                            value={settings.sickDayFixedAmount}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                sickDayFixedAmount: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>

          {/* 4th Section: Kameralar boshqaruvi va Jonli Kamera Player */}
          <CamerasSettingsSection
            camerasEnabled={settings.camerasEnabled ?? true}
            hideCamerasOnWeekends={settings.hideCamerasOnWeekends ?? true}
            onConfigChange={(patch) =>
              setSettings((prev) => (prev ? { ...prev, ...patch } : prev))
            }
          />

          {/* 5th Section: Filiallar boshqaruvi va Yangi filial qo'shish */}
          <BranchesSettingsSection
            branches={branches}
            onOpenAddModal={() => setIsBranchModalOpen(true)}
            onDeleteBranch={handleDeleteBranch}
          />
        </>
      )}

      {/* Create Branch Modal */}
      <CreateBranchModal
        isOpen={isBranchModalOpen}
        onClose={() => setIsBranchModalOpen(false)}
        onSubmit={handleCreateBranch}
      />
    </div>
  );
};

export default SettingsPage;
