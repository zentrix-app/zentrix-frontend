'use client';

import React, { useState, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

export interface WithdrawalRecord {
  id: string;
  amount: number;
  date: string;
  network: string;
  wallet: string;
  status: 'Thành công' | 'Đang xử lý' | 'Thất bại';
  txHash?: string;
  fee: number;
}

type WithdrawalTab = 'payout' | 'history' | 'security';
type CryptoNetwork = 'USDT-BEP20' | 'USDT-TRC20' | 'USDC-ERC20';

const CRYPTO_NETWORKS: {
  id: CryptoNetwork;
  name: string;
  chain: string;
  fee: string;
  minWithdraw: number;
}[] = [
  {
    id: 'USDT-BEP20',
    name: 'USDT (BNB Smart Chain)',
    chain: 'BEP-20',
    fee: '0.00 USD',
    minWithdraw: 50
  },
  {
    id: 'USDT-TRC20',
    name: 'USDT (TRON Network)',
    chain: 'TRC-20',
    fee: '1.00 USD',
    minWithdraw: 50
  },
  {
    id: 'USDC-ERC20',
    name: 'USDC (Ethereum Mainnet)',
    chain: 'ERC-20',
    fee: '3.50 USD',
    minWithdraw: 100
  }
];

export default function WithdrawalPage() {
  const t = useTranslations('withdrawal');
  const tCommon = useTranslations('common');
  const [activeTab, setActiveTab] = useState<WithdrawalTab>('payout');

  // --- Financial Balances ---
  const [availableBalance, setAvailableBalance] = useState(15240.5);
  const [pendingBalance, setPendingBalance] = useState(0.0);
  const [withdrawnTotal, setWithdrawnTotal] = useState(8500.0);

  // --- Payout & Wallet State ---
  const [selectedNetwork, setSelectedNetwork] = useState<CryptoNetwork>('USDT-BEP20');
  const [walletAddress, setWalletAddress] = useState('0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971');
  const [isSavingWallet, setIsSavingWallet] = useState(false);
  const [withdrawInput, setWithdrawInput] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  // --- Security & Email OTP State ---
  const [emailAddress] = useState('user1234@gmail.com');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [showOTPEntry, setShowOTPEntry] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isConfirmingOTP, setIsConfirmingOTP] = useState(false);

  // --- History Search & Filters ---
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<
    'all' | 'Thành công' | 'Đang xử lý'
  >('all');

  // --- History Records ---
  const [history, setHistory] = useState<WithdrawalRecord[]>([
    {
      id: 'WD-010',
      amount: 5000.0,
      date: '2026-05-15 14:10',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0xe8a95d40df35c7f8c057193ab4d5cf33a59bd2d9e05f013d56b4618e4ff88902',
      fee: 0
    },
    {
      id: 'WD-009',
      amount: 3500.0,
      date: '2026-05-02 09:45',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x7a3d92ecf6b7c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72ef13ea0',
      fee: 0
    },
    {
      id: 'WD-008',
      amount: 1200.0,
      date: '2026-04-20 16:30',
      network: 'USDT (TRC-20)',
      wallet: 'TYDzsYUEpvnYmQk4zgpG77Gf9y4P2cKpQe',
      status: 'Thành công',
      txHash: '0x4b7f329ea7c89f5bc3e284a1e94cf68bd93b5847293bcfd81ad94cfec839bf01',
      fee: 1.0
    },
    {
      id: 'WD-007',
      amount: 2450.0,
      date: '2026-04-12 11:15',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x88c42b78d2b968a3e9cde61a6813470d01ba293cfd8123e421a94cb2cf5b6a71',
      fee: 0
    },
    {
      id: 'WD-006',
      amount: 950.0,
      date: '2026-03-28 08:20',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x99ad8837e29bcfa273183017a61d19db2cfd812e9bcf281ac948cfbe231a4781',
      fee: 0
    },
    {
      id: 'WD-005',
      amount: 4100.0,
      date: '2026-03-15 15:40',
      network: 'USDC (ERC-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x15f8ea94cdb59ac2731d102e3ab9f2d1e05f013d56b4618e4ff88902c2e0b571',
      fee: 3.5
    },
    {
      id: 'WD-004',
      amount: 1800.0,
      date: '2026-02-25 10:05',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x27ecfb38173d19ae3ab238a29a1b183fbc3cf72ef13ea01b183fbc3cf72ef13ea0',
      fee: 0
    },
    {
      id: 'WD-003',
      amount: 3200.0,
      date: '2026-02-10 14:50',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x38bcf82a1d94cfec839bf01ef2b97c93848b57a1b3294318c4cbe8495029a1b1',
      fee: 0
    },
    {
      id: 'WD-002',
      amount: 750.0,
      date: '2026-01-20 09:15',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x49efc839bf01ef2b97c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72',
      fee: 0
    },
    {
      id: 'WD-001',
      amount: 2150.0,
      date: '2026-01-05 13:40',
      network: 'USDT (BEP-20)',
      wallet: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
      status: 'Thành công',
      txHash: '0x50fbc3cf72ef13ea01b183fbc3cf72ef13ea01b183fbc3cf72ef13ea01b183fbc3',
      fee: 0
    }
  ]);

  // --- Handlers ---
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2
    }).format(val);
  };

  const truncateHash = (hash?: string) => {
    if (!hash) return 'N/A';
    return `${hash.slice(0, 8)}...${hash.slice(-6)}`;
  };

  const handleSaveWallet = () => {
    if (!walletAddress.trim()) {
      toast.error('Wallet address cannot be empty!');
      return;
    }
    if (selectedNetwork === 'USDT-BEP20' || selectedNetwork === 'USDC-ERC20') {
      if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress.trim())) {
        toast.error('Invalid EVM address format (0x...)!');
        return;
      }
    } else if (selectedNetwork === 'USDT-TRC20') {
      if (!/^T[a-zA-Z0-9]{33}$/.test(walletAddress.trim())) {
        toast.error('Invalid TRON address format (T...)!');
        return;
      }
    }

    setIsSavingWallet(true);
    setTimeout(() => {
      setIsSavingWallet(false);
      toast.success(`Saved destination wallet for ${selectedNetwork}!`);
    }, 800);
  };

  const handleSendOTP = () => {
    setIsSendingOTP(true);
    setTimeout(() => {
      setIsSendingOTP(false);
      setShowOTPEntry(true);
      toast.success('Verification OTP code sent to your email!');
    }, 900);
  };

  const handleConfirmOTP = () => {
    if (otpCode.length < 4) {
      toast.error('Please enter the valid OTP code!');
      return;
    }

    setIsConfirmingOTP(true);
    setTimeout(() => {
      setIsConfirmingOTP(false);
      setIsEmailVerified(true);
      setShowOTPEntry(false);
      toast.success('Email verification successful!');
    }, 900);
  };

  const handleSetAmountPercent = (percent: number) => {
    const amount = (availableBalance * percent) / 100;
    setWithdrawInput(amount.toFixed(2));
  };

  const handleWithdrawSubmit = () => {
    const amount = parseFloat(withdrawInput);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid withdrawal amount!');
      return;
    }
    if (amount > availableBalance) {
      toast.error('Available balance is insufficient!');
      return;
    }

    const currentNetworkConfig = CRYPTO_NETWORKS.find((n) => n.id === selectedNetwork);
    if (currentNetworkConfig && amount < currentNetworkConfig.minWithdraw) {
      toast.error(
        `Minimum withdrawal amount for ${currentNetworkConfig.chain} is $${currentNetworkConfig.minWithdraw}!`
      );
      return;
    }

    setIsSubmittingWithdraw(true);
    setTimeout(() => {
      setIsSubmittingWithdraw(false);
      setAvailableBalance((prev) => prev - amount);
      setPendingBalance((prev) => prev + amount);
      setWithdrawInput('');

      // Generate TxHash
      const hex = '0123456789abcdef';
      let randomHash = '0x';
      for (let i = 0; i < 64; i++) {
        randomHash += hex[Math.floor(Math.random() * 16)];
      }

      const nextIndex = history.length + 1;
      const newId = `WD-${String(nextIndex).padStart(3, '0')}`;
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const newRecord: WithdrawalRecord = {
        id: newId,
        amount: amount,
        date: dateStr,
        network: currentNetworkConfig?.name || selectedNetwork,
        wallet: walletAddress,
        status: 'Đang xử lý',
        txHash: randomHash,
        fee: selectedNetwork === 'USDT-TRC20' ? 1.0 : selectedNetwork === 'USDC-ERC20' ? 3.5 : 0
      };

      setHistory((prev) => [newRecord, ...prev]);
      toast.success('Withdrawal request submitted! Processing on-chain.');

      setTimeout(() => {
        setHistory((prevList) =>
          prevList.map((rec) => {
            if (rec.id === newId) {
              return { ...rec, status: 'Thành công' };
            }
            return rec;
          })
        );
        setPendingBalance((prev) => Math.max(0, prev - amount));
        setWithdrawnTotal((prev) => prev + amount);
        toast.info(`Payout order ${newId} (${formatCurrency(amount)}) approved successfully!`);
      }, 5000);
    }, 1200);
  };

  const handleCopyHash = (hash?: string) => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    toast.success('Copied TxHash!');
  };

  const handleExportHistoryCSV = () => {
    if (!history.length) {
      toast.error('No withdrawal records to export!');
      return;
    }

    const headers = 'Order ID,Amount ($),Date,Network,Wallet,TxHash,Fee ($),Status\n';
    const rows = history
      .map(
        (r) =>
          `"${r.id}",${r.amount},"${r.date}","${r.network}","${r.wallet}","${r.txHash || ''}",${r.fee},"${r.status}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `withdrawals-ledger.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Exported ${history.length} payout records!`);
  };

  // Filtered History
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchSearch =
        item.id.toLowerCase().includes(historySearch.toLowerCase()) ||
        (item.txHash && item.txHash.toLowerCase().includes(historySearch.toLowerCase())) ||
        item.wallet.toLowerCase().includes(historySearch.toLowerCase());

      const matchStatus =
        historyStatusFilter === 'all' ? true : item.status === historyStatusFilter;

      return matchSearch && matchStatus;
    });
  }, [history, historySearch, historyStatusFilter]);

  const activeNetworkConfig =
    CRYPTO_NETWORKS.find((n) => n.id === selectedNetwork) || CRYPTO_NETWORKS[0];

  return (
    <PageContainer>
      <div className='w-full space-y-6 animate-in fade-in duration-300 select-none'>
        {/* 1. Header & Navigation Tabs */}
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/30 pb-4'>
          <div className='space-y-1'>
            <div className='flex items-center gap-2.5'>
              <div className='p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-sm'>
                <Icons.wallet className='size-5' />
              </div>
              <h2 className='text-2xl font-black tracking-tight text-foreground'>{t('title')}</h2>
            </div>
            <p className='text-xs text-muted-foreground font-medium'>{t('subtitle')}</p>
          </div>

          {/* Navigation Pills */}
          <div className='flex items-center bg-muted/40 p-1 rounded-2xl border border-border/40 text-xs font-bold shrink-0 shadow-inner'>
            <button
              onClick={() => setActiveTab('payout')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
                activeTab === 'payout'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <Icons.coin className='size-3.5' />
              <span>{t('tabPayout')}</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
                activeTab === 'history'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <Icons.history className='size-3.5' />
              <span>{t('tabHistory', { count: history.length })}</span>
            </button>

            <button
              onClick={() => setActiveTab('security')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-all ${
                activeTab === 'security'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <Icons.shieldCheck className='size-3.5' />
              <span>{t('tabSecurity')}</span>
            </button>
          </div>
        </div>

        {/* 2. Top Financial Balance KPI Summary */}
        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
          {/* Box 1: Available Balance */}
          <Card className='bg-card/40 border border-emerald-500/30 p-5 rounded-2xl shadow-sm hover:border-emerald-500/60 transition-all relative overflow-hidden group'>
            <div className='absolute -right-4 -top-4 w-20 h-20 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all' />
            <div className='flex items-center justify-between relative z-10'>
              <span className='text-[10px] font-black uppercase tracking-wider text-emerald-400'>
                {t('availableBalance')}
              </span>
              <div className='p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'>
                <Icons.coin className='size-4' />
              </div>
            </div>
            <p className='text-2xl sm:text-3xl font-black font-mono text-emerald-400 mt-2 tracking-tight relative z-10'>
              {formatCurrency(availableBalance)}
            </p>
            <div className='mt-3 flex items-center justify-between text-[11px] font-bold text-muted-foreground relative z-10'>
              <span>{t('readyToWithdraw')}</span>
              <span className='text-emerald-400 flex items-center gap-1 font-mono'>
                <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse' />
                {t('instant')}
              </span>
            </div>
          </Card>

          {/* Box 2: Pending Balance */}
          <Card className='bg-card/40 border border-amber-500/30 p-5 rounded-2xl shadow-sm hover:border-amber-500/60 transition-all relative overflow-hidden group'>
            <div className='absolute -right-4 -top-4 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all' />
            <div className='flex items-center justify-between relative z-10'>
              <span className='text-[10px] font-black uppercase tracking-wider text-amber-400'>
                {t('pendingBalance')}
              </span>
              <div className='p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20'>
                <Icons.clock className='size-4' />
              </div>
            </div>
            <p className='text-2xl sm:text-3xl font-black font-mono text-amber-300 mt-2 tracking-tight relative z-10'>
              {formatCurrency(pendingBalance)}
            </p>
            <div className='mt-3 flex items-center justify-between text-[11px] font-bold text-muted-foreground relative z-10'>
              <span>Lệnh đang chạy on-chain</span>
              <span className='text-amber-400 font-mono'>
                {t('ordersPending', { count: pendingBalance > 0 ? 1 : 0 })}
              </span>
            </div>
          </Card>

          {/* Box 3: Total Withdrawn */}
          <Card className='bg-card/40 border border-border/50 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all relative overflow-hidden group'>
            <div className='absolute -right-4 -top-4 w-20 h-20 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all' />
            <div className='flex items-center justify-between relative z-10'>
              <span className='text-[10px] font-black uppercase tracking-wider text-muted-foreground'>
                {t('totalWithdrawn')}
              </span>
              <div className='p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20'>
                <Icons.wallet className='size-4' />
              </div>
            </div>
            <p className='text-2xl sm:text-3xl font-black font-mono text-foreground mt-2 tracking-tight relative z-10'>
              {formatCurrency(withdrawnTotal)}
            </p>
            <div className='mt-3 flex items-center justify-between text-[11px] font-bold text-muted-foreground relative z-10'>
              <span>10 phiếu lệnh hoàn tất</span>
              <span className='text-primary font-mono font-black'>{t('onChainComplete')}</span>
            </div>
          </Card>
        </div>

        {/* 3. TAB 1: Payout & Wallet Management */}
        {activeTab === 'payout' && (
          <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-in fade-in duration-200'>
            {/* Left: Withdrawal Form (Col 7) */}
            <div className='lg:col-span-7 space-y-6'>
              <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 relative overflow-hidden space-y-6'>
                <div className='flex items-center justify-between border-b border-border/20 pb-4'>
                  <div className='space-y-0.5'>
                    <CardTitle className='text-base font-black text-foreground flex items-center gap-2'>
                      <Icons.coin className='size-4.5 text-primary' />
                      {t('createTitle')}
                    </CardTitle>
                    <CardDescription className='text-xs text-muted-foreground'>
                      {t('createDesc')}
                    </CardDescription>
                  </div>
                  <span className='px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-primary text-xs font-mono font-black'>
                    {t('dailyLimit')}
                  </span>
                </div>

                {/* Step 1: Select Crypto Network */}
                <div className='space-y-2.5'>
                  <label className='text-xs font-black uppercase tracking-wider text-muted-foreground block'>
                    {t('step1Network')}
                  </label>
                  <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                    {CRYPTO_NETWORKS.map((net) => {
                      const isSelected = selectedNetwork === net.id;
                      return (
                        <button
                          key={net.id}
                          type='button'
                          onClick={() => setSelectedNetwork(net.id)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary/30 text-foreground'
                              : 'bg-muted/20 border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                          }`}
                        >
                          <div className='flex items-center justify-between'>
                            <span className='font-mono font-black text-xs text-foreground'>
                              {net.chain}
                            </span>
                            {isSelected && <Icons.check className='size-3.5 text-primary' />}
                          </div>
                          <p className='text-[10px] text-muted-foreground font-medium mt-1 truncate'>
                            {net.name}
                          </p>
                          <span className='text-[10px] text-emerald-400 font-bold block mt-1.5'>
                            Phí: {net.fee}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Destination Wallet Address */}
                <div className='space-y-2.5'>
                  <div className='flex items-center justify-between'>
                    <label className='text-xs font-black uppercase tracking-wider text-muted-foreground block'>
                      {t('step2Wallet', { chain: activeNetworkConfig.chain })}
                    </label>
                    <span className='text-[10px] text-emerald-400 font-bold flex items-center gap-1'>
                      <Icons.check className='size-3' />
                      {t('defaultWalletSaved')}
                    </span>
                  </div>
                  <div className='flex items-stretch gap-2.5'>
                    <Input
                      type='text'
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      placeholder={t('walletPlaceholder')}
                      className='h-11 bg-background/50 border-border/60 text-xs sm:text-sm font-mono font-bold text-foreground focus-visible:ring-primary rounded-xl'
                    />
                    <Button
                      onClick={handleSaveWallet}
                      disabled={isSavingWallet}
                      variant='outline'
                      className='h-11 px-4 rounded-xl border-border/60 text-xs font-black gap-1.5 shrink-0 hover:bg-muted/50'
                    >
                      {isSavingWallet ? (
                        <Icons.spinner className='size-4 animate-spin' />
                      ) : (
                        <Icons.deviceFloppy className='size-4 text-primary' />
                      )}
                      <span>{t('saveWalletBtn')}</span>
                    </Button>
                  </div>
                </div>

                {/* Step 3: Withdrawal Amount */}
                <div className='space-y-2.5'>
                  <div className='flex items-center justify-between'>
                    <label className='text-xs font-black uppercase tracking-wider text-muted-foreground block'>
                      {t('step3Amount')}
                    </label>
                    <span className='text-xs font-mono font-bold text-muted-foreground'>
                      {t('available')}{' '}
                      <span className='text-emerald-400 font-black'>
                        {formatCurrency(availableBalance)}
                      </span>
                    </span>
                  </div>

                  <div className='relative flex items-center'>
                    <span className='absolute left-3.5 text-base font-bold text-muted-foreground font-mono'>
                      $
                    </span>
                    <Input
                      type='number'
                      value={withdrawInput}
                      onChange={(e) => setWithdrawInput(e.target.value)}
                      placeholder='0.00'
                      min={activeNetworkConfig.minWithdraw}
                      step='any'
                      className='pl-8 pr-20 h-12 bg-background/50 border-border/60 text-lg font-mono font-black text-foreground focus-visible:ring-primary rounded-xl'
                    />
                    <button
                      type='button'
                      onClick={() => handleSetAmountPercent(100)}
                      className='absolute right-3 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-black font-mono transition-all'
                    >
                      {tCommon('max')}
                    </button>
                  </div>

                  {/* Percentage Presets */}
                  <div className='flex items-center gap-2 pt-1'>
                    {[25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type='button'
                        onClick={() => handleSetAmountPercent(pct)}
                        className='flex-1 py-1 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/40 text-xs font-black font-mono text-muted-foreground hover:text-foreground transition-all'
                      >
                        {pct === 100 ? t('all100') : `${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cost Breakdown & Confirmation */}
                <div className='p-4 rounded-xl bg-muted/20 border border-border/40 space-y-2 text-xs'>
                  <div className='flex items-center justify-between text-muted-foreground'>
                    <span>{t('fee')}</span>
                    <span className='font-mono font-bold text-emerald-400'>
                      {activeNetworkConfig.fee}
                    </span>
                  </div>
                  <div className='flex items-center justify-between text-muted-foreground'>
                    <span>{t('estimatedTime')}</span>
                    <span className='font-mono font-bold text-foreground'>
                      {t('estimatedTimeValue')}
                    </span>
                  </div>
                  <div className='flex items-center justify-between text-muted-foreground'>
                    <span>{t('minLimit')}</span>
                    <span className='font-mono font-bold text-foreground'>
                      ${activeNetworkConfig.minWithdraw}.00 USD
                    </span>
                  </div>
                  <div className='border-t border-border/30 pt-2 flex items-center justify-between font-black text-sm'>
                    <span className='text-foreground'>{t('expectedReceived')}</span>
                    <span className='font-mono text-emerald-400 text-base'>
                      {withdrawInput && parseFloat(withdrawInput) > 0
                        ? formatCurrency(parseFloat(withdrawInput))
                        : '$0.00'}
                    </span>
                  </div>
                </div>

                {/* Submit Button */}
                <Button
                  onClick={handleWithdrawSubmit}
                  disabled={isSubmittingWithdraw}
                  className='w-full h-12 rounded-xl bg-primary text-primary-foreground font-black text-sm gap-2 shadow-lg shadow-primary/20 hover:bg-primary/90 active:scale-98 transition-all'
                >
                  {isSubmittingWithdraw ? (
                    <Icons.spinner className='size-5 animate-spin' />
                  ) : (
                    <Icons.wallet className='size-5' />
                  )}
                  <span>{t('submitBtn')}</span>
                </Button>
              </Card>
            </div>

            {/* Right: Security & Identity Summary (Col 5) */}
            <div className='lg:col-span-5 space-y-6'>
              {/* Card 1: Identity & Email Verification */}
              <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4'>
                <div className='flex items-center justify-between border-b border-border/20 pb-3'>
                  <div className='flex items-center gap-2'>
                    <Icons.mail className='size-4 text-blue-400' />
                    <CardTitle className='text-sm font-black text-foreground'>
                      {t('identityTitle')}
                    </CardTitle>
                  </div>
                  {isEmailVerified ? (
                    <span className='px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1'>
                      <Icons.shieldCheck className='size-3' />
                      {t('verified')}
                    </span>
                  ) : (
                    <span className='px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1'>
                      <Icons.clock className='size-3' />
                      {t('unverified')}
                    </span>
                  )}
                </div>

                <p className='text-xs text-muted-foreground'>{t('identityDesc')}</p>

                <div className='space-y-3'>
                  <div className='flex items-stretch gap-2'>
                    <Input
                      type='email'
                      value={emailAddress}
                      disabled
                      className='h-10 bg-muted/20 border-border/40 text-xs font-bold text-muted-foreground rounded-xl cursor-not-allowed'
                    />
                    {!isEmailVerified && !showOTPEntry && (
                      <Button
                        onClick={handleSendOTP}
                        disabled={isSendingOTP}
                        variant='outline'
                        className='h-10 px-3.5 rounded-xl border-border/60 text-xs font-black gap-1.5 shrink-0 hover:bg-muted/50'
                      >
                        {isSendingOTP ? (
                          <Icons.spinner className='size-4 animate-spin' />
                        ) : (
                          <Icons.send className='size-3.5 text-primary' />
                        )}
                        <span>{t('sendOtp')}</span>
                      </Button>
                    )}
                  </div>

                  {showOTPEntry && (
                    <div className='p-3.5 rounded-xl bg-muted/25 border border-border/40 space-y-2.5 animate-in slide-in-from-top-2 duration-200'>
                      <label className='text-[10px] font-black text-muted-foreground uppercase tracking-widest block'>
                        {t('enterOtp')}
                      </label>
                      <div className='flex gap-2'>
                        <Input
                          type='text'
                          value={otpCode}
                          onChange={(e) =>
                            setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder='123456'
                          maxLength={6}
                          className='h-10 text-center font-mono font-black tracking-widest text-sm bg-background/60 border-border/60 rounded-xl'
                        />
                        <Button
                          onClick={handleConfirmOTP}
                          disabled={isConfirmingOTP}
                          className='h-10 px-4 rounded-xl bg-primary text-primary-foreground font-black text-xs gap-1 shrink-0'
                        >
                          {isConfirmingOTP ? (
                            <Icons.spinner className='size-3.5 animate-spin' />
                          ) : (
                            <Icons.check className='size-3.5' />
                          )}
                          <span>{t('verifyBtn')}</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {/* Card 2: Security Checklist */}
              <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4'>
                <div className='flex items-center justify-between border-b border-border/20 pb-3'>
                  <div className='flex items-center gap-2'>
                    <Icons.shieldCheck className='size-4 text-emerald-400' />
                    <CardTitle className='text-sm font-black text-foreground'>
                      {t('securityLevelTitle')}
                    </CardTitle>
                  </div>
                  <span className='text-xs font-black font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded'>
                    {isEmailVerified ? '100%' : '75%'}
                  </span>
                </div>

                <div className='space-y-2.5 text-xs'>
                  <div className='flex items-center justify-between p-2.5 rounded-xl bg-muted/20 border border-border/30'>
                    <span className='flex items-center gap-2 text-foreground font-bold'>
                      <Icons.circleCheck className='size-4 text-emerald-400' />
                      Clerk Authentication
                    </span>
                    <span className='text-[10px] text-emerald-400 font-bold'>ACTIVE</span>
                  </div>

                  <div className='flex items-center justify-between p-2.5 rounded-xl bg-muted/20 border border-border/30'>
                    <span className='flex items-center gap-2 text-foreground font-bold'>
                      <Icons.circleCheck className='size-4 text-emerald-400' />
                      Destination Wallet (EVM / BEP-20)
                    </span>
                    <span className='text-[10px] text-emerald-400 font-bold'>SAVED</span>
                  </div>

                  <div className='flex items-center justify-between p-2.5 rounded-xl bg-muted/20 border border-border/30'>
                    <span className='flex items-center gap-2 text-foreground font-bold'>
                      {isEmailVerified ? (
                        <Icons.circleCheck className='size-4 text-emerald-400' />
                      ) : (
                        <Icons.alertCircle className='size-4 text-amber-400' />
                      )}
                      Email OTP Verification
                    </span>
                    <span
                      className={`text-[10px] font-bold ${isEmailVerified ? 'text-emerald-400' : 'text-amber-400'}`}
                    >
                      {isEmailVerified ? t('verified') : t('unverified')}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* 4. TAB 2: Full Withdrawal History Ledger Table */}
        {activeTab === 'history' && (
          <div className='space-y-4 animate-in fade-in duration-200'>
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl overflow-hidden'>
              <CardHeader className='p-5 border-b border-border/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div className='space-y-0.5'>
                  <CardTitle className='text-base font-black text-foreground flex items-center gap-2'>
                    <Icons.history className='size-4.5 text-primary' />
                    {t('ledgerTitle')}
                  </CardTitle>
                  <CardDescription className='text-xs text-muted-foreground'>
                    {t('ledgerDesc', { count: history.length })}
                  </CardDescription>
                </div>

                {/* Actions: Search, Filter, Export */}
                <div className='flex flex-wrap items-center gap-2.5'>
                  <div className='relative w-full sm:w-60'>
                    <Icons.search className='absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground' />
                    <Input
                      placeholder={t('searchPlaceholder')}
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className='h-9 pl-8 text-xs bg-background/50 rounded-xl border-border/60'
                    />
                  </div>

                  <div className='flex items-center bg-muted/40 p-0.5 rounded-xl border border-border/40 text-xs font-bold'>
                    <button
                      onClick={() => setHistoryStatusFilter('all')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        historyStatusFilter === 'all'
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tCommon('all')}
                    </button>
                    <button
                      onClick={() => setHistoryStatusFilter('Thành công')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        historyStatusFilter === 'Thành công'
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tCommon('success')}
                    </button>
                    <button
                      onClick={() => setHistoryStatusFilter('Đang xử lý')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        historyStatusFilter === 'Đang xử lý'
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tCommon('processing')}
                    </button>
                  </div>

                  <Button
                    onClick={handleExportHistoryCSV}
                    variant='outline'
                    size='sm'
                    className='h-9 px-3 rounded-xl border-border/60 text-xs font-bold gap-1.5 hover:bg-muted/50 text-foreground'
                  >
                    <Icons.download className='size-3.5 text-primary' />
                    <span>{tCommon('exportCsv')}</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className='p-0 overflow-x-auto'>
                <table className='w-full text-left text-xs border-collapse min-w-[700px]'>
                  <thead>
                    <tr className='border-b border-border/30 bg-muted/20 text-muted-foreground font-extrabold uppercase text-[10px] tracking-wider'>
                      <th className='py-3 px-4'>{t('colOrderId')}</th>
                      <th className='py-3 px-4 text-right'>{t('colAmount')}</th>
                      <th className='py-3 px-4'>{t('colNetwork')}</th>
                      <th className='py-3 px-4'>{t('colWallet')}</th>
                      <th className='py-3 px-4'>{t('colTxHash')}</th>
                      <th className='py-3 px-4'>{t('colDate')}</th>
                      <th className='py-3 px-4 text-center'>{t('colStatus')}</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-border/15 font-medium'>
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan={7} className='py-12 text-center text-muted-foreground'>
                          {tCommon('noData')}
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((rec) => (
                        <tr key={rec.id} className='hover:bg-muted/20 transition-colors group'>
                          <td className='py-3.5 px-4 font-mono font-black text-foreground'>
                            {rec.id}
                          </td>
                          <td className='py-3.5 px-4 text-right font-mono font-black text-emerald-400 text-sm'>
                            +{formatCurrency(rec.amount)}
                          </td>
                          <td className='py-3.5 px-4'>
                            <span className='px-2 py-0.5 rounded text-[10px] font-black font-mono bg-muted/40 border border-border/40 text-foreground'>
                              {rec.network}
                            </span>
                          </td>
                          <td
                            className='py-3.5 px-4 font-mono text-muted-foreground text-xs'
                            title={rec.wallet}
                          >
                            {truncateHash(rec.wallet)}
                          </td>
                          <td className='py-3.5 px-4'>
                            {rec.txHash ? (
                              <div className='flex items-center gap-1.5'>
                                <span className='font-mono font-bold text-foreground text-xs'>
                                  {truncateHash(rec.txHash)}
                                </span>
                                <button
                                  onClick={() => handleCopyHash(rec.txHash)}
                                  title={tCommon('copy')}
                                  className='p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground'
                                >
                                  <Icons.copy className='size-3.5' />
                                </button>
                                <a
                                  href={`https://bscscan.com/tx/${rec.txHash}`}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  title='View on BscScan Explorer'
                                  className='p-1 rounded hover:bg-muted text-blue-400 hover:text-blue-300'
                                >
                                  <Icons.externalLink className='size-3.5' />
                                </a>
                              </div>
                            ) : (
                              <span className='text-muted-foreground'>...</span>
                            )}
                          </td>
                          <td className='py-3.5 px-4 font-mono text-[11px] text-muted-foreground'>
                            {rec.date}
                          </td>
                          <td className='py-3.5 px-4 text-center'>
                            {rec.status === 'Thành công' ? (
                              <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'>
                                <Icons.shieldCheck className='size-3' />
                                {tCommon('success')}
                              </span>
                            ) : (
                              <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/10 border border-amber-500/25 text-amber-400 animate-pulse'>
                                <Icons.clock className='size-3' />
                                {tCommon('processing')}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 5. TAB 3: Security */}
        {activeTab === 'security' && (
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch animate-in fade-in duration-200'>
            {/* Email OTP Security Card */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4'>
              <div className='flex items-center justify-between border-b border-border/20 pb-3'>
                <div className='space-y-0.5'>
                  <CardTitle className='text-base font-black text-foreground'>
                    {t('identityTitle')}
                  </CardTitle>
                  <CardDescription className='text-xs text-muted-foreground'>
                    {t('identityDesc')}
                  </CardDescription>
                </div>
                {isEmailVerified ? (
                  <span className='px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-xs font-black'>
                    {t('verified')}
                  </span>
                ) : (
                  <span className='px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/25 text-xs font-black'>
                    {t('unverified')}
                  </span>
                )}
              </div>

              <div className='space-y-3 pt-2'>
                <label className='text-xs font-bold text-muted-foreground block'>Email:</label>
                <Input
                  value={emailAddress}
                  disabled
                  className='h-11 bg-muted/20 text-xs font-mono font-bold text-foreground'
                />

                {!isEmailVerified && (
                  <Button
                    onClick={handleSendOTP}
                    disabled={isSendingOTP}
                    className='w-full h-11 rounded-xl bg-primary text-primary-foreground font-black text-xs gap-1.5'
                  >
                    {isSendingOTP ? (
                      <Icons.spinner className='size-4 animate-spin' />
                    ) : (
                      <Icons.send className='size-4' />
                    )}
                    <span>{t('sendOtp')}</span>
                  </Button>
                )}
              </div>
            </Card>

            {/* Withdrawal Rules Card */}
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 space-y-4 flex flex-col justify-between'>
              <div className='space-y-3'>
                <div className='flex items-center justify-between border-b border-border/20 pb-3'>
                  <CardTitle className='text-base font-black text-foreground'>
                    Payout Guidelines & Limits
                  </CardTitle>
                  <span className='px-2.5 py-1 rounded-full text-xs font-black bg-primary/10 text-primary border border-primary/25'>
                    24/7 Automated
                  </span>
                </div>

                <div className='space-y-2 text-xs text-muted-foreground leading-relaxed'>
                  <p>
                    • Minimum withdrawal:{' '}
                    <span className='font-bold text-foreground'>$50.00 USD</span> (BEP-20 / TRC-20)
                    & <span className='font-bold text-foreground'>$100.00 USD</span> (ERC-20).
                  </p>
                  <p>
                    • Maximum daily limit:{' '}
                    <span className='font-bold text-foreground'>$50,000.00 USD / day</span> for
                    Master IB accounts.
                  </p>
                  <p>• Automated on-chain payout processing within 5 - 15 minutes.</p>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
