import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { settingsApi } from '../api';
import { Button } from '@/shared/ui/Button';
import { AvatarDropzone } from '@/shared/ui/AvatarDropzone';
import { TelegramConnectCard } from '@/shared/ui/TelegramConnectCard';
import { useT } from '@/shared/i18n';

export const UserProfileSettingsSection: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const { t } = useT();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  const handleUploadAvatar = async (dataUrl: string) => {
    try {
      setIsSavingAvatar(true);
      const updated = await settingsApi.updateProfile({ avatarUrl: dataUrl });
      updateUser({ avatarUrl: updated.avatarUrl ?? dataUrl });
      toast.success(t('avatar.saved'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('avatar.errProcess'));
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setIsSavingAvatar(true);
      await settingsApi.updateProfile({ avatarUrl: null });
      updateUser({ avatarUrl: null });
      toast.info(t('avatar.removed'));
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('avatar.errProcess'));
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error('Login (telefon raqami) bo‘sh bo‘lishi mumkin emas!');
      return;
    }
    if (!fullName.trim()) {
      toast.error('Ism-familiya kiritilishi shart!');
      return;
    }

    try {
      setIsSavingProfile(true);
      const updated = await settingsApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
      });
      updateUser({ fullName: updated.fullName, phone: updated.phone });
      toast.success('Profil va login ma’lumotlari muvaffaqiyatli saqlandi!');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Profilni yangilashda xatolik yuz berdi';
      toast.error(msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Iltimos, amaldagi joriy parolingizni kiriting!');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Yangi parol kamida 6 belgidan iborat bo‘lishi shart!');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Yangi parol va tasdiqlovchi parol mos kelmadi!');
      return;
    }

    try {
      setIsSavingPassword(true);
      const res = await settingsApi.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success(res.message || 'Maxfiy parol muvaffaqiyatli yangilandi!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Parolni yangilashda xatolik yuz berdi';
      toast.error(msg);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'direktor':
      case 'director':
        return { label: 'Direktor (Rahbar)', color: '#0d9488', bg: '#ccfbf1' };
      case 'tarbiyachi':
      case 'teacher':
        return { label: 'Tarbiyachi', color: '#2563eb', bg: '#dbeafe' };
      case 'hisobchi':
      case 'accountant':
        return { label: 'Bosh Hisobchi', color: '#d97706', bg: '#fef3c7' };
      case 'hamshira':
      case 'nurse':
        return { label: 'Hamshira (Tibbiyot)', color: '#dc2626', bg: '#fee2e2' };
      case 'superadmin':
        return { label: 'SaaS Superadmin', color: '#7c3aed', bg: '#ede9fe' };
      case 'parent':
      case 'ota_ona':
        return { label: 'Ota-ona kabineti', color: '#0d9488', bg: '#ccfbf1' };
      default:
        return { label: role || 'Foydalanuvchi', color: '#475569', bg: '#f1f5f9' };
    }
  };

  const badge = getRoleBadge(user?.role);

  return (
    <div className="card" style={{ padding: 24, border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>👤</span> Shaxsiy profil va Xavfsizlik sozlamalari
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Har bir profil egasi o‘z login (telefon raqami) va maxfiy parolini erkin o‘zgartirishi mumkin
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tizimdagi rolingiz:</span>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              color: badge.color,
              background: badge.bg,
            }}
          >
            {badge.label}
          </span>
        </div>
      </div>

      <AvatarDropzone
        fullName={user?.fullName}
        avatarUrl={user?.avatarUrl}
        isSaving={isSavingAvatar}
        onUpload={handleUploadAvatar}
        onRemove={handleRemoveAvatar}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 24 }}>
        {/* Profile / Login Change Card */}
        <form
          onSubmit={handleUpdateProfile}
          style={{
            background: 'var(--bg-canvas)',
            padding: 20,
            borderRadius: 10,
            border: '1px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>📱</span> Login va Shaxsiy ma’lumotlar
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              F.I.O (To‘liq ism-sharif) *
            </label>
            <input
              type="text"
              className="branch-select"
              style={{ width: '100%', height: 40, background: 'var(--bg-surface)' }}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Dilnoza Murodova"
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              Telefon raqam *
            </label>
            <input
              type="text"
              className="branch-select"
              style={{ width: '100%', height: 40, background: 'var(--bg-surface)' }}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998 90 123 45 67"
              required
            />
            <span style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
              ℹ️ Tizimga kirishda {user?.username ? `«${user.username}» logini yoki ` : ''}ushbu telefon raqam ishlatiladi
            </span>
          </div>

          {user?.username && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-light)',
                fontSize: 12.5,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Tizim logini (Username):</span>
              <code style={{ fontWeight: 700, color: 'var(--brand-primary)', fontSize: 13 }}>
                {user.username}
              </code>
            </div>
          )}

          <div style={{ marginTop: 'auto', paddingTop: 6 }}>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSavingProfile}
              style={{ width: '100%', height: 38 }}
            >
              {isSavingProfile ? 'Saqlanmoqda...' : 'Login ma’lumotlarini saqlash'}
            </Button>
          </div>
        </form>

        {/* Password Change Card */}
        <form
          onSubmit={handleChangePassword}
          style={{
            background: 'var(--bg-canvas)',
            padding: 20,
            borderRadius: 10,
            border: '1px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🔐</span> Maxfiy parolni o‘zgartirish
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              Joriy maxfiy parol *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showCurrentPass ? 'text' : 'password'}
                className="branch-select"
                style={{ width: '100%', height: 40, background: 'var(--bg-surface)', paddingRight: 38 }}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Amaldagi parolni kiriting"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPass(!showCurrentPass)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 14,
                  color: '#64748b',
                }}
                title={showCurrentPass ? 'Yashirish' : 'Ko‘rsatish'}
              >
                {showCurrentPass ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                Yangi parol *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  className="branch-select"
                  style={{ width: '100%', height: 40, background: 'var(--bg-surface)', paddingRight: 38 }}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 6 belgi"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 14,
                    color: '#64748b',
                  }}
                  title={showNewPass ? 'Yashirish' : 'Ko‘rsatish'}
                >
                  {showNewPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                Tasdiqlash *
              </label>
              <input
                type={showNewPass ? 'text' : 'password'}
                className="branch-select"
                style={{ width: '100%', height: 40, background: 'var(--bg-surface)' }}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Qayta kiriting"
                required
              />
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: 6 }}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={isSavingPassword}
              style={{ width: '100%', height: 38, borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
            >
              {isSavingPassword ? 'Yangilanmoqda...' : 'Yangi parolni tasdiqlash'}
            </Button>
          </div>
        </form>
      </div>

      {/* Telegram Botga ulanish kartasi (har bir profil egasi uchun) */}
      <div style={{ marginTop: 20 }}>
        <TelegramConnectCard compact />
      </div>
    </div>
  );
};
