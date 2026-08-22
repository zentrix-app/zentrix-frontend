'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface BrokerConfig {
  id: string;
  name: string;
  category: 'forex' | 'crypto';
  logo: string;
  color: string;
  rebatePercent: number;
  rebateFormatted: string;
  partnerCode: string;
  registerUrl: string;
  idType: string;
  placeholder: string;
  guideSteps: string[];
}

const BROKERS_CONFIG: BrokerConfig[] = [
  // Forex
  {
    id: 'exness',
    name: 'Exness',
    category: 'forex',
    logo: 'EX',
    color: '#10B981',
    rebatePercent: 100,
    rebateFormatted: '100.0%',
    partnerCode: 'backcomio',
    registerUrl: 'https://one.exness-track.com/a/backcomio',
    idType: 'Số Tài Khoản MT4 / MT5',
    placeholder: 'Ví dụ: 14209124 (MT5)',
    guideSteps: [
      'Mở Khu vực Cá nhân (Personal Area) trên Exness.',
      'Sao chép số tài khoản MT4 hoặc MT5 thực.',
      'Nếu chuyển IB: Gửi hỗ trợ Exness đổi sang đối tác backcomio.'
    ]
  },
  {
    id: 'hfm',
    name: 'HFM',
    category: 'forex',
    logo: 'HF',
    color: '#EF4444',
    rebatePercent: 100,
    rebateFormatted: '100.0%',
    partnerCode: 'p9o7f2ai25',
    registerUrl: 'https://www.hfm.com/?refid=p9o7f2ai25',
    idType: 'Số myHF ID / MT4 Account ID',
    placeholder: 'Ví dụ: 334190',
    guideSteps: [
      'Đăng nhập tài khoản myHF Portal.',
      'Lấy mã myHF ID hoặc số tài khoản MT4/MT5.',
      'Dán mã vào ô bên dưới để liên kết.'
    ]
  },
  {
    id: 'vantage',
    name: 'Vantage',
    category: 'forex',
    logo: 'VT',
    color: '#3B82F6',
    rebatePercent: 100,
    rebateFormatted: '100.0%',
    partnerCode: 'bcglobal',
    registerUrl:
      'https://www.vantagemarkets.com/forex-trading/forex-trading-account/?affid=bcglobal',
    idType: 'Số Tài Khoản Live ID',
    placeholder: 'Ví dụ: 5501239',
    guideSteps: [
      'Đăng nhập Client Portal Vantage.',
      'Lấy số tài khoản Live MT4/MT5.',
      'Nhập vào form để nhận hoàn phí tự động.'
    ]
  },
  {
    id: 'xm',
    name: 'XM Global',
    category: 'forex',
    logo: 'XM',
    color: '#A855F7',
    rebatePercent: 90,
    rebateFormatted: '90.0%',
    partnerCode: 'BCGLOBAL',
    registerUrl: 'https://clicks.pipaffiliates.com/c?c=BCGLOBAL',
    idType: 'Số Tài Khoản MT4 / MT5 ID',
    placeholder: 'Ví dụ: 8812034',
    guideSteps: [
      'Đăng nhập Member Area sàn XM.',
      'Lấy ID tài khoản MT4/MT5.',
      'Dán vào form để hoàn tất.'
    ]
  },

  // Crypto
  {
    id: 'binance',
    name: 'Binance',
    category: 'crypto',
    logo: 'B',
    color: '#F3BA2F',
    rebatePercent: 50,
    rebateFormatted: '50.0%',
    partnerCode: 'ZENTRIX88',
    registerUrl: 'https://accounts.binance.com/register?ref=ZENTRIX88',
    idType: 'Mã UID (User ID)',
    placeholder: 'Ví dụ: 89234102',
    guideSteps: [
      'Đăng nhập ứng dụng hoặc website Binance.',
      'Sao chép mã UID gồm 8-10 chữ số trong Profile.',
      'Dán mã UID vào ô bên dưới.'
    ]
  },
  {
    id: 'bybit',
    name: 'Bybit',
    category: 'crypto',
    logo: 'BY',
    color: '#FF9900',
    rebatePercent: 45,
    rebateFormatted: '45.0%',
    partnerCode: 'ZENTRIX_BY',
    registerUrl: 'https://partner.bybit.com/b/ZENTRIX_BY',
    idType: 'Mã UID (User ID)',
    placeholder: 'Ví dụ: 12459021',
    guideSteps: [
      'Đăng nhập tài khoản sàn Bybit.',
      'Bấm vào Avatar để lấy mã UID.',
      'Dán mã UID vào form để kết nối.'
    ]
  },
  {
    id: 'okx',
    name: 'OKX',
    category: 'crypto',
    logo: 'OK',
    color: '#38BDF8',
    rebatePercent: 40,
    rebateFormatted: '40.0%',
    partnerCode: 'ZENTRIX_OKX',
    registerUrl: 'https://www.okx.com/join/ZENTRIX_OKX',
    idType: 'Mã UID (User ID)',
    placeholder: 'Ví dụ: 45012389',
    guideSteps: [
      'Đăng nhập tài khoản sàn OKX.',
      'Vào mục Profile để copy UID.',
      'Dán mã UID vào form.'
    ]
  },
  {
    id: 'bingx',
    name: 'BingX',
    category: 'crypto',
    logo: 'BX',
    color: '#6366F1',
    rebatePercent: 45,
    rebateFormatted: '45.0%',
    partnerCode: 'ZENTRIX_BX',
    registerUrl: 'https://bingx.com/invite/ZENTRIX_BX',
    idType: 'Mã UID (User ID)',
    placeholder: 'Ví dụ: 9912034',
    guideSteps: [
      'Đăng nhập sàn BingX.',
      'Sao chép UID trong phần tài khoản.',
      'Nhập vào form bên dưới.'
    ]
  }
];

interface ConnectedAccount {
  id: string;
  brokerId: string;
  brokerName: string;
  brokerLogo: string;
  brokerColor: string;
  uid: string;
  label: string;
  rate: string;
  date: string;
  status: 'active' | 'pending';
}

export default function ConnectExchangePage() {
  const t = useTranslations('exchange.connect');
  const tCommon = useTranslations('common');

  const [category, setCategory] = useState<'forex' | 'crypto'>('forex');
  const [selectedBrokerId, setSelectedBrokerId] = useState<string>('exness');
  const [uidInput, setUidInput] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [connectedList, setConnectedList] = useState<ConnectedAccount[]>([
    {
      id: 'LNK-001',
      brokerId: 'exness',
      brokerName: 'Exness',
      brokerLogo: 'EX',
      brokerColor: '#10B981',
      uid: '14209124',
      label: 'trader1@gmail.com',
      rate: '100.0%',
      date: '2026-05-10',
      status: 'active'
    },
    {
      id: 'LNK-002',
      brokerId: 'binance',
      brokerName: 'Binance',
      brokerLogo: 'B',
      brokerColor: '#F3BA2F',
      uid: '88219401',
      label: 'trader.vip@gmail.com',
      rate: '50.0%',
      date: '2026-05-02',
      status: 'active'
    },
    {
      id: 'LNK-003',
      brokerId: 'bybit',
      brokerName: 'Bybit',
      brokerLogo: 'BY',
      brokerColor: '#FF9900',
      uid: '41092834',
      label: 'scalper@gmail.com',
      rate: '45.0%',
      date: '2026-04-25',
      status: 'active'
    }
  ]);

  const selectedBroker = BROKERS_CONFIG.find((b) => b.id === selectedBrokerId) || BROKERS_CONFIG[0];

  const filteredBrokers = BROKERS_CONFIG.filter((b) => b.category === category);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uidInput.trim()) {
      toast.error(t('uidPlaceholder'));
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);

      const newRecord: ConnectedAccount = {
        id: `LNK-${String(connectedList.length + 1).padStart(3, '0')}`,
        brokerId: selectedBroker.id,
        brokerName: selectedBroker.name,
        brokerLogo: selectedBroker.logo,
        brokerColor: selectedBroker.color,
        uid: uidInput.trim(),
        label: accountEmail.trim() || `Tài khoản ${selectedBroker.name}`,
        rate: selectedBroker.rebateFormatted,
        date: new Date().toLocaleDateString('vi-VN'),
        status: 'active'
      };

      setConnectedList([newRecord, ...connectedList]);
      setIsSuccess(true);
      toast.success(t('successTitle'));
    }, 700);
  };

  return (
    <PageContainer>
      <div className='w-full space-y-6 animate-in fade-in duration-300 select-none pb-8'>
        {/* 1. Header Banner */}
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/30 pb-4'>
          <div className='space-y-1'>
            <div className='flex items-center gap-3'>
              <Link href='/dashboard/exchange-manager'>
                <Button
                  variant='outline'
                  size='sm'
                  className='h-9 px-3 rounded-xl font-bold flex items-center gap-1.5 hover:bg-muted/50 text-muted-foreground hover:text-foreground text-xs bg-background/50 border-border/60'
                >
                  <Icons.chevronLeft className='size-4' />
                  <span>{t('backToList')}</span>
                </Button>
              </Link>
              <h2 className='text-2xl sm:text-3xl font-black tracking-tight text-foreground'>
                {t('title')}
              </h2>
            </div>
          </div>

          <span className='px-3.5 py-1.5 rounded-xl text-xs font-black bg-primary/10 border border-primary/20 text-primary w-fit shrink-0'>
            {t('connectedCount', { count: connectedList.length })}
          </span>
        </div>

        {/* 2. Main 2-Column Connection Terminal (Full Width Grid) */}
        {!isSuccess ? (
          <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full'>
            {/* Left Column: Select Broker (Col 5) */}
            <div className='lg:col-span-5 space-y-4'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-black text-foreground uppercase tracking-wider'>
                  {t('step1')}
                </span>

                {/* Category Switcher */}
                <div className='flex items-center bg-white/5 p-0.5 rounded-lg border border-white/10 text-xs font-bold'>
                  <button
                    type='button'
                    onClick={() => {
                      setCategory('forex');
                      setSelectedBrokerId('exness');
                    }}
                    className={`px-3 py-1 rounded-md transition-all ${
                      category === 'forex'
                        ? 'bg-primary text-black font-black shadow-xs'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Forex
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      setCategory('crypto');
                      setSelectedBrokerId('binance');
                    }}
                    className={`px-3 py-1 rounded-md transition-all ${
                      category === 'crypto'
                        ? 'bg-primary text-black font-black shadow-xs'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Crypto
                  </button>
                </div>
              </div>

              {/* Broker Selection Grid */}
              <div className='grid grid-cols-2 gap-2.5'>
                {filteredBrokers.map((broker) => {
                  const isSelected = selectedBrokerId === broker.id;
                  return (
                    <button
                      key={broker.id}
                      type='button'
                      onClick={() => setSelectedBrokerId(broker.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 relative overflow-hidden group ${
                        isSelected
                          ? 'border-primary bg-primary/10 ring-2 ring-primary/30 shadow-md'
                          : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20'
                      }`}
                    >
                      <div
                        className='size-10 rounded-xl flex items-center justify-center font-black text-xs border shrink-0'
                        style={{
                          backgroundColor: `${broker.color}15`,
                          borderColor: `${broker.color}35`,
                          color: broker.color
                        }}
                      >
                        {broker.logo}
                      </div>

                      <div className='min-w-0 flex-1'>
                        <span
                          className={`text-sm font-bold truncate block ${isSelected ? 'text-white font-black' : 'text-gray-200'}`}
                        >
                          {broker.name}
                        </span>
                        <span className='text-xs text-primary font-mono font-bold block'>
                          Hoàn {broker.rebateFormatted}
                        </span>
                      </div>

                      {isSelected && (
                        <div className='absolute top-2 right-2 size-4 rounded-full bg-primary flex items-center justify-center'>
                          <Icons.check className='size-2.5 text-black stroke-[3]' />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Connection Form & Steps (Col 7) */}
            <div className='lg:col-span-7 space-y-4'>
              <div className='space-y-1'>
                <span className='text-xs font-black text-foreground uppercase tracking-wider'>
                  {t('step2', { name: selectedBroker.name })}
                </span>
              </div>

              <div className='rounded-2xl border border-white/10 bg-white/[0.02] p-6 lg:p-7 space-y-5 backdrop-blur-xl shadow-xl'>
                <form onSubmit={handleSubmit} className='space-y-4'>
                  {/* UID Input */}
                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-white block uppercase tracking-wider'>
                      {t('uidLabel', { type: selectedBroker.idType })}{' '}
                      <span className='text-red-400'>*</span>
                    </label>
                    <Input
                      value={uidInput}
                      onChange={(e) => setUidInput(e.target.value)}
                      placeholder={selectedBroker.placeholder}
                      required
                      className='h-12 bg-white/5 border-white/15 text-base font-mono font-black text-white rounded-xl focus-visible:ring-primary placeholder:text-gray-500'
                    />
                    <p className='text-[11px] text-gray-400'>
                      {t('uidNote', { code: selectedBroker.partnerCode })}
                    </p>
                  </div>

                  {/* Email Input */}
                  <div className='space-y-1.5'>
                    <label className='text-xs font-semibold text-gray-300 block'>
                      {t('accountLabel')}
                    </label>
                    <Input
                      type='email'
                      value={accountEmail}
                      onChange={(e) => setAccountEmail(e.target.value)}
                      placeholder={t('accountLabelPlaceholder')}
                      className='h-11 bg-white/5 border-white/10 text-xs rounded-xl text-white'
                    />
                  </div>

                  {/* 3 Step Concise Guide */}
                  <div className='p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2 text-xs text-gray-400'>
                    <span className='font-bold text-white block text-[11px] uppercase tracking-wider'>
                      {t('guideTitle', { name: selectedBroker.name })}
                    </span>
                    {selectedBroker.guideSteps.map((step, idx) => (
                      <div key={idx} className='flex items-start gap-2.5'>
                        <span className='size-4 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5'>
                          {idx + 1}
                        </span>
                        <p className='leading-tight'>{step}</p>
                      </div>
                    ))}
                  </div>

                  {/* Submit Button */}
                  <button
                    type='submit'
                    disabled={isSubmitting}
                    className='w-full py-4 rounded-xl bg-primary hover:bg-primary/90 text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/25 active:scale-98 transition-all disabled:opacity-50 mt-2'
                  >
                    {isSubmitting ? (
                      <Icons.spinner className='size-4 animate-spin' />
                    ) : (
                      <Icons.check className='size-4 stroke-[3]' />
                    )}
                    <span>
                      {isSubmitting
                        ? t('submitting')
                        : t('submitBtn', { name: selectedBroker.name })}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          /* Success Receipt Card */
          <div className='max-w-xl mx-auto py-8 animate-in zoom-in-95 duration-200'>
            <div className='rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card/80 to-card/40 p-8 space-y-5 text-center shadow-2xl backdrop-blur-2xl'>
              <div className='size-14 rounded-2xl bg-primary/20 border border-primary/40 text-primary flex items-center justify-center mx-auto shadow-lg shadow-primary/30'>
                <Icons.circleCheck className='size-8 text-primary' />
              </div>

              <div className='space-y-1'>
                <h3 className='text-xl sm:text-2xl font-black text-white'>{t('successTitle')}</h3>
                <p className='text-xs sm:text-sm text-gray-400'>
                  {t('successDesc', { name: selectedBroker.name, uid: uidInput })}
                </p>
              </div>

              <div className='p-4 rounded-2xl bg-black/40 border border-white/10 text-xs text-left space-y-2 font-medium'>
                <div className='flex items-center justify-between text-gray-400'>
                  <span>{t('exchange')}</span>
                  <span className='font-bold text-white'>{selectedBroker.name}</span>
                </div>
                <div className='flex items-center justify-between text-gray-400'>
                  <span>{t('uid')}</span>
                  <span className='font-mono font-bold text-white'>{uidInput}</span>
                </div>
                <div className='flex items-center justify-between text-gray-400'>
                  <span>{t('rebateRate')}</span>
                  <span className='font-mono font-bold text-primary text-sm'>
                    {selectedBroker.rebateFormatted}
                  </span>
                </div>
                <div className='flex items-center justify-between text-gray-400 border-t border-white/10 pt-2'>
                  <span>{t('status')}</span>
                  <span className='text-emerald-400 font-bold flex items-center gap-1.5'>
                    <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse' />
                    {t('statusLive')}
                  </span>
                </div>
              </div>

              <div className='flex items-center justify-center gap-3 pt-2'>
                <button
                  type='button'
                  onClick={() => {
                    setUidInput('');
                    setAccountEmail('');
                    setIsSuccess(false);
                  }}
                  className='px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold text-white transition-colors'
                >
                  {t('linkAnother')}
                </button>

                <Link href='/dashboard/exchange-manager'>
                  <button
                    type='button'
                    className='px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-primary/20'
                  >
                    <span>{t('backToExchanges')}</span>
                    <Icons.arrowRight className='size-3.5' />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 3. Connected Accounts Ledger (Full Width Table) */}
        <div className='space-y-3 pt-6 border-t border-white/10 w-full'>
          <div className='flex items-center justify-between'>
            <h3 className='text-base font-bold text-white'>
              {t('linkedTableTitle', { count: connectedList.length })}
            </h3>
          </div>

          <div className='rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden backdrop-blur-xl w-full'>
            <div className='overflow-x-auto w-full'>
              <table className='w-full text-left text-xs border-collapse min-w-[550px]'>
                <thead>
                  <tr className='border-b border-white/10 bg-white/[0.03] text-gray-400 font-bold uppercase text-[10px] tracking-wider'>
                    <th className='py-3.5 px-4'>{t('colCode')}</th>
                    <th className='py-3.5 px-4'>{t('colExchange')}</th>
                    <th className='py-3.5 px-4'>{t('colUid')}</th>
                    <th className='py-3.5 px-4'>{t('colLabel')}</th>
                    <th className='py-3.5 px-4 text-center'>{t('colRate')}</th>
                    <th className='py-3.5 px-4 text-center'>{t('colStatus')}</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-white/5 font-medium'>
                  {connectedList.map((item) => (
                    <tr key={item.id} className='hover:bg-white/[0.02] transition-colors'>
                      <td className='py-3.5 px-4 font-mono text-gray-400'>{item.id}</td>
                      <td className='py-3.5 px-4'>
                        <div className='flex items-center gap-2'>
                          <div
                            className='size-7 rounded-lg flex items-center justify-center font-bold text-[10px] border'
                            style={{
                              backgroundColor: `${item.brokerColor}15`,
                              borderColor: `${item.brokerColor}35`,
                              color: item.brokerColor
                            }}
                          >
                            {item.brokerLogo}
                          </div>
                          <span className='font-bold text-white'>{item.brokerName}</span>
                        </div>
                      </td>
                      <td className='py-3.5 px-4 font-mono font-bold text-white'>{item.uid}</td>
                      <td className='py-3.5 px-4 text-gray-300'>{item.label}</td>
                      <td className='py-3.5 px-4 text-center font-mono font-bold text-primary'>
                        {item.rate}
                      </td>
                      <td className='py-3.5 px-4 text-center'>
                        <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'>
                          <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse' />
                          {t('statusActive')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
