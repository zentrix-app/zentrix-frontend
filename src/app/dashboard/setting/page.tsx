'use client';

import React, { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useUser } from '@clerk/nextjs';
import { useTranslations } from 'next-intl';

type SettingSection = 'profile' | 'appearance' | 'security' | 'notifications';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const { user } = useUser();
  const [activeSection, setActiveSection] = useState<SettingSection>('profile');

  // --- Profile State ---
  const [displayName, setDisplayName] = useState(user?.fullName || 'Nguyễn Văn Thắng');
  const [email] = useState(user?.emailAddresses[0]?.emailAddress || 'admin_f0@zentrix.io');
  const [phoneNumber, setPhoneNumber] = useState('+84 988 123 456');
  const [telegramUsername, setTelegramUsername] = useState('@thang_master_ib');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // --- Appearance State ---
  const [currency, setCurrency] = useState<'USD' | 'USDT' | 'VND'>('USD');
  const [compactTable, setCompactTable] = useState(false);

  // --- Security State ---
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [isUpdating2FA, setIsUpdating2FA] = useState(false);

  // --- Notifications State ---
  const [notifyCommission, setNotifyCommission] = useState(true);
  const [notifyPayout, setNotifyPayout] = useState(true);
  const [notifySecurity, setNotifySecurity] = useState(true);

  const handleSaveProfile = () => {
    setIsSavingProfile(true);
    setTimeout(() => {
      setIsSavingProfile(false);
      toast.success(t('profile.saveBtn') + ' successful!');
    }, 800);
  };

  return (
    <PageContainer>
      <div className='w-full space-y-6 animate-in fade-in duration-300 select-none'>
        {/* Header */}
        <div className='space-y-1 border-b border-border/30 pb-4'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-sm'>
              <Icons.settings className='size-5' />
            </div>
            <h2 className='text-2xl font-black tracking-tight text-foreground'>{t('title')}</h2>
          </div>
          <p className='text-xs text-muted-foreground font-medium'>{t('subtitle')}</p>
        </div>

        {/* Navigation Tabs */}
        <div className='flex items-center bg-muted/40 p-1 rounded-2xl border border-border/40 text-xs font-bold w-fit shadow-inner flex-wrap gap-1'>
          <button
            onClick={() => setActiveSection('profile')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
              activeSection === 'profile'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icons.user className='size-3.5' />
            <span>{t('tabProfile')}</span>
          </button>

          <button
            onClick={() => setActiveSection('appearance')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
              activeSection === 'appearance'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icons.palette className='size-3.5' />
            <span>{t('tabAppearance')}</span>
          </button>

          <button
            onClick={() => setActiveSection('security')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
              activeSection === 'security'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icons.shieldCheck className='size-3.5' />
            <span>{t('tabSecurity')}</span>
          </button>

          <button
            onClick={() => setActiveSection('notifications')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
              activeSection === 'notifications'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Icons.notification className='size-3.5' />
            <span>{t('tabNotifications')}</span>
          </button>
        </div>

        {/* SECTION 1: PROFILE */}
        {activeSection === 'profile' && (
          <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-in fade-in duration-200'>
            {/* Left: Profile Form (Col 8) */}
            <div className='lg:col-span-8 space-y-6'>
              <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-5'>
                <div className='border-b border-border/20 pb-3 space-y-0.5'>
                  <CardTitle className='text-base font-black text-foreground'>
                    {t('profile.title')}
                  </CardTitle>
                  <CardDescription className='text-xs text-muted-foreground'>
                    {t('profile.desc')}
                  </CardDescription>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-muted-foreground block'>
                      {t('profile.fullName')}
                    </label>
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className='h-11 bg-background/50 border-border/60 text-xs font-bold rounded-xl'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-muted-foreground block'>
                      {t('profile.email')}
                    </label>
                    <Input
                      value={email}
                      disabled
                      className='h-11 bg-muted/20 border-border/40 text-xs font-mono font-bold text-muted-foreground rounded-xl cursor-not-allowed'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-muted-foreground block'>
                      {t('profile.phone')}
                    </label>
                    <Input
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className='h-11 bg-background/50 border-border/60 text-xs font-mono font-bold rounded-xl'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-muted-foreground block'>
                      {t('profile.telegram')}
                    </label>
                    <Input
                      value={telegramUsername}
                      onChange={(e) => setTelegramUsername(e.target.value)}
                      className='h-11 bg-background/50 border-border/60 text-xs font-mono font-bold rounded-xl'
                    />
                  </div>
                </div>

                <div className='pt-2 flex justify-end'>
                  <Button
                    onClick={handleSaveProfile}
                    disabled={isSavingProfile}
                    className='h-10 px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs gap-1.5 shadow-md shadow-primary/20'
                  >
                    {isSavingProfile ? (
                      <Icons.spinner className='size-4 animate-spin' />
                    ) : (
                      <Icons.deviceFloppy className='size-4' />
                    )}
                    <span>{t('profile.saveBtn')}</span>
                  </Button>
                </div>
              </Card>
            </div>

            {/* Right: Role & VIP Card (Col 4) */}
            <div className='lg:col-span-4 space-y-6'>
              <Card className='bg-gradient-to-br from-primary/15 via-card/50 to-card/30 border border-primary/25 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4 text-center flex flex-col items-center justify-center'>
                <div className='size-16 rounded-3xl bg-primary/20 border border-primary/40 text-primary font-black text-2xl flex items-center justify-center shadow-lg shadow-primary/20'>
                  F0
                </div>
                <div className='space-y-1'>
                  <h3 className='text-base font-black text-foreground'>{displayName}</h3>
                  <p className='text-xs text-muted-foreground font-mono'>admin_f0@zentrix.io</p>
                </div>

                <div className='w-full pt-3 border-t border-border/30 grid grid-cols-2 gap-2 text-xs'>
                  <div className='p-2 rounded-xl bg-background/40 border border-border/40'>
                    <span className='text-[10px] text-muted-foreground block font-bold'>
                      {t('profile.role')}
                    </span>
                    <span className='font-black text-primary font-mono'>Master IB</span>
                  </div>
                  <div className='p-2 rounded-xl bg-background/40 border border-border/40'>
                    <span className='text-[10px] text-muted-foreground block font-bold'>
                      {t('profile.rebate')}
                    </span>
                    <span className='font-black text-emerald-400 font-mono'>
                      {t('profile.maxRate')}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* SECTION 2: APPEARANCE & LOCALIZATION */}
        {activeSection === 'appearance' && (
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch animate-in fade-in duration-200'>
            {/* Theme & Display */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-5'>
              <div className='border-b border-border/20 pb-3 space-y-0.5'>
                <CardTitle className='text-base font-black text-foreground'>
                  {t('appearance.title')}
                </CardTitle>
                <CardDescription className='text-xs text-muted-foreground'>
                  {t('appearance.desc')}
                </CardDescription>
              </div>

              <div className='space-y-4'>
                <div className='space-y-2'>
                  <label className='text-xs font-bold text-muted-foreground block'>
                    {t('appearance.currency')}
                  </label>
                  <div className='grid grid-cols-3 gap-3'>
                    {(['USD', 'USDT', 'VND'] as const).map((curr) => (
                      <button
                        key={curr}
                        onClick={() => {
                          setCurrency(curr);
                          toast.success(`Currency switched to ${curr}`);
                        }}
                        className={`p-3 rounded-xl border text-center font-black font-mono text-xs transition-all ${
                          currency === curr
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-muted/20 border-border/40 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className='flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-border/30'>
                  <div className='space-y-0.5'>
                    <p className='text-xs font-bold text-foreground'>
                      {t('appearance.compactTable')}
                    </p>
                    <p className='text-[10px] text-muted-foreground'>
                      {t('appearance.compactTableDesc')}
                    </p>
                  </div>
                  <button
                    onClick={() => setCompactTable(!compactTable)}
                    className={`size-6 rounded-lg font-black text-xs flex items-center justify-center transition-all ${
                      compactTable
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted border border-border/60 text-muted-foreground'
                    }`}
                  >
                    {compactTable ? '✓' : ''}
                  </button>
                </div>
              </div>
            </Card>

            {/* Language & Regional */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-5'>
              <div className='border-b border-border/20 pb-3 space-y-0.5'>
                <CardTitle className='text-base font-black text-foreground'>
                  {t('appearance.langTitle')}
                </CardTitle>
                <CardDescription className='text-xs text-muted-foreground'>
                  {t('appearance.langDesc')}
                </CardDescription>
              </div>

              <div className='space-y-4'>
                <div className='space-y-2'>
                  <label className='text-xs font-bold text-muted-foreground block'>
                    {t('appearance.langInterface')}
                  </label>
                  <div className='grid grid-cols-2 gap-3'>
                    <button
                      onClick={() => {
                        document.cookie = 'NEXT_LOCALE=vi; path=/; max-age=31536000; SameSite=Lax';
                        window.location.reload();
                      }}
                      className='p-3 rounded-xl bg-muted/20 border border-border/40 hover:border-primary text-foreground font-black text-xs text-center transition-all'
                    >
                      {t('appearance.vietnamese')}
                    </button>
                    <button
                      onClick={() => {
                        document.cookie = 'NEXT_LOCALE=en; path=/; max-age=31536000; SameSite=Lax';
                        window.location.reload();
                      }}
                      className='p-3 rounded-xl bg-muted/20 border border-border/40 hover:border-primary text-foreground font-black text-xs text-center transition-all'
                    >
                      {t('appearance.english')}
                    </button>
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-muted-foreground block'>
                    {t('appearance.timezone')}
                  </label>
                  <Input
                    value='(GMT+07:00) Bangkok, Hanoi, Jakarta'
                    disabled
                    className='h-11 bg-muted/20 text-xs font-bold'
                  />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* SECTION 3: SECURITY & 2FA */}
        {activeSection === 'security' && (
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch animate-in fade-in duration-200'>
            {/* 2FA Card */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-5 flex flex-col justify-between'>
              <div className='space-y-4'>
                <div className='flex items-center justify-between border-b border-border/20 pb-3'>
                  <div className='space-y-0.5'>
                    <CardTitle className='text-base font-black text-foreground'>
                      {t('security.title')}
                    </CardTitle>
                    <CardDescription className='text-xs text-muted-foreground'>
                      {t('security.desc')}
                    </CardDescription>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      twoFactorEnabled
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                        : 'bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    {twoFactorEnabled ? t('security.enabled') : t('security.disabled')}
                  </span>
                </div>

                <div className='p-3.5 rounded-xl bg-muted/20 border border-border/30 text-xs text-muted-foreground space-y-1.5'>
                  <p className='font-bold text-foreground'>Security Check:</p>
                  <p>• Payout verification code.</p>
                  <p>• Destination wallet modifications.</p>
                </div>
              </div>

              <Button
                onClick={() => {
                  setIsUpdating2FA(true);
                  setTimeout(() => {
                    setIsUpdating2FA(false);
                    setTwoFactorEnabled(!twoFactorEnabled);
                    toast.success(twoFactorEnabled ? '2FA disabled' : '2FA enabled successfully!');
                  }, 600);
                }}
                disabled={isUpdating2FA}
                variant='outline'
                className='w-full h-11 rounded-xl border-border/60 text-xs font-black gap-2 hover:bg-muted/50'
              >
                {isUpdating2FA ? (
                  <Icons.spinner className='size-4 animate-spin' />
                ) : (
                  <Icons.shieldCheck className='size-4 text-primary' />
                )}
                <span>{twoFactorEnabled ? t('security.disableBtn') : t('security.enableBtn')}</span>
              </Button>
            </Card>

            {/* Active Sessions */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4'>
              <div className='border-b border-border/20 pb-3 space-y-0.5'>
                <CardTitle className='text-base font-black text-foreground'>
                  {t('security.sessionsTitle')}
                </CardTitle>
                <CardDescription className='text-xs text-muted-foreground'>
                  {t('security.sessionsDesc')}
                </CardDescription>
              </div>

              <div className='space-y-3 text-xs'>
                <div className='p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between'>
                  <div className='space-y-0.5'>
                    <div className='flex items-center gap-2'>
                      <p className='font-bold text-foreground'>{t('security.currentDevice')}</p>
                      <span className='px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-black'>
                        {t('security.currentBadge')}
                      </span>
                    </div>
                    <p className='text-[10px] text-muted-foreground font-mono'>
                      IP: 118.70.192.44 • TP. Hồ Chí Minh, VN
                    </p>
                  </div>
                  <span className='size-2 rounded-full bg-emerald-500 animate-pulse' />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* SECTION 4: NOTIFICATIONS */}
        {activeSection === 'notifications' && (
          <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-5 animate-in fade-in duration-200'>
            <div className='border-b border-border/20 pb-3 space-y-0.5'>
              <CardTitle className='text-base font-black text-foreground'>
                {t('notifications.title')}
              </CardTitle>
              <CardDescription className='text-xs text-muted-foreground'>
                {t('notifications.desc')}
              </CardDescription>
            </div>

            <div className='space-y-3 text-xs'>
              <div className='flex items-center justify-between p-3.5 rounded-xl bg-muted/20 border border-border/30'>
                <div className='space-y-0.5'>
                  <p className='font-bold text-foreground'>{t('notifications.newCommission')}</p>
                  <p className='text-[11px] text-muted-foreground'>
                    {t('notifications.newCommissionDesc')}
                  </p>
                </div>
                <button
                  onClick={() => setNotifyCommission(!notifyCommission)}
                  className={`size-6 rounded-lg font-black text-xs flex items-center justify-center transition-all ${
                    notifyCommission
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted border border-border/60 text-muted-foreground'
                  }`}
                >
                  {notifyCommission ? '✓' : ''}
                </button>
              </div>

              <div className='flex items-center justify-between p-3.5 rounded-xl bg-muted/20 border border-border/30'>
                <div className='space-y-0.5'>
                  <p className='font-bold text-foreground'>{t('notifications.payout')}</p>
                  <p className='text-[11px] text-muted-foreground'>
                    {t('notifications.payoutDesc')}
                  </p>
                </div>
                <button
                  onClick={() => setNotifyPayout(!notifyPayout)}
                  className={`size-6 rounded-lg font-black text-xs flex items-center justify-center transition-all ${
                    notifyPayout
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted border border-border/60 text-muted-foreground'
                  }`}
                >
                  {notifyPayout ? '✓' : ''}
                </button>
              </div>

              <div className='flex items-center justify-between p-3.5 rounded-xl bg-muted/20 border border-border/30'>
                <div className='space-y-0.5'>
                  <p className='font-bold text-foreground'>{t('notifications.securityAlerts')}</p>
                  <p className='text-[11px] text-muted-foreground'>
                    {t('notifications.securityAlertsDesc')}
                  </p>
                </div>
                <button
                  onClick={() => setNotifySecurity(!notifySecurity)}
                  className={`size-6 rounded-lg font-black text-xs flex items-center justify-center transition-all ${
                    notifySecurity
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted border border-border/60 text-muted-foreground'
                  }`}
                >
                  {notifySecurity ? '✓' : ''}
                </button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
