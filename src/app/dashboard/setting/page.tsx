'use client';

import React, { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  IconWallet,
  IconMail,
  IconCoin,
  IconHistory,
  IconDeviceFloppy,
  IconSend,
  IconCheck,
  IconClock,
  IconShieldCheck,
  IconLoader2,
  IconExternalLink,
  IconCopy,
  IconSettings
} from '@tabler/icons-react';

interface WithdrawalRecord {
  id: string;
  amount: number;
  date: string;
  method: string;
  status: 'Thành công' | 'Đang xử lý' | 'Thất bại';
  txHash?: string;
  fee: number;
}

export default function SettingsPage() {
  // --- Left Column States ---
  const [walletAddress, setWalletAddress] = useState('0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971');
  const [isSavingWallet, setIsSavingWallet] = useState(false);

  const [emailAddress] = useState('vanthang23032001@gmail.com');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [showOTPEntry, setShowOTPEntry] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isConfirmingOTP, setIsConfirmingOTP] = useState(false);

  // --- Right Column States ---
  const [availableBalance, setAvailableBalance] = useState(15240.5);
  const [pendingBalance, setPendingBalance] = useState(0.0);
  const [withdrawnTotal, setWithdrawnTotal] = useState(8500.0);
  const [withdrawInput, setWithdrawInput] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  // 10 recent withdrawal logs for a high-end finance experience
  const [history, setHistory] = useState<WithdrawalRecord[]>([
    {
      id: 'wd-001',
      amount: 5000.0,
      date: '2026-05-15 14:10',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0xe8a95d40df35c7f8c057193ab4d5cf33a59bd2d9e05f013d56b4618e4ff88902',
      fee: 0
    },
    {
      id: 'wd-002',
      amount: 3500.0,
      date: '2026-05-02 09:45',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x7a3d92ecf6b7c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72ef13ea0',
      fee: 0
    },
    {
      id: 'wd-003',
      amount: 1200.0,
      date: '2026-04-20 16:30',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x4b7f329ea7c89f5bc3e284a1e94cf68bd93b5847293bcfd81ad94cfec839bf01',
      fee: 0
    },
    {
      id: 'wd-004',
      amount: 2450.0,
      date: '2026-04-12 11:15',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x88c42b78d2b968a3e9cde61a6813470d01ba293cfd8123e421a94cb2cf5b6a71',
      fee: 0
    },
    {
      id: 'wd-005',
      amount: 950.0,
      date: '2026-03-28 08:20',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x99ad8837e29bcfa273183017a61d19db2cfd812e9bcf281ac948cfbe231a4781',
      fee: 0
    },
    {
      id: 'wd-006',
      amount: 4100.0,
      date: '2026-03-15 15:40',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x15f8ea94cdb59ac2731d102e3ab9f2d1e05f013d56b4618e4ff88902c2e0b571',
      fee: 0
    },
    {
      id: 'wd-007',
      amount: 1800.0,
      date: '2026-02-25 10:05',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x27ecfb38173d19ae3ab238a29a1b183fbc3cf72ef13ea01b183fbc3cf72ef13ea0',
      fee: 0
    },
    {
      id: 'wd-008',
      amount: 3200.0,
      date: '2026-02-10 14:50',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x38bcf82a1d94cfec839bf01ef2b97c93848b57a1b3294318c4cbe8495029a1b1',
      fee: 0
    },
    {
      id: 'wd-009',
      amount: 750.0,
      date: '2026-01-20 09:15',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x49efc839bf01ef2b97c93848b57a1b3294318c4cbe8495029a1b183fbc3cf72',
      fee: 0
    },
    {
      id: 'wd-010',
      amount: 2150.0,
      date: '2026-01-05 13:40',
      method: 'EVM',
      status: 'Thành công',
      txHash: '0x50fbc3cf72ef13ea01b183fbc3cf72ef13ea01b183fbc3cf72ef13ea01b183fbc3',
      fee: 0
    }
  ]);

  // --- Handlers ---
  const handleSaveWallet = () => {
    if (!walletAddress.trim()) {
      toast.error('Địa chỉ ví không được để trống!');
      return;
    }
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      toast.error('Địa chỉ ví EVM không đúng định dạng!');
      return;
    }

    setIsSavingWallet(true);
    setTimeout(() => {
      setIsSavingWallet(false);
      toast.success('Đã lưu địa chỉ ví EVM nhận doanh khấu thành công!');
    }, 1000);
  };

  const handleSendOTP = () => {
    setIsSendingOTP(true);
    setTimeout(() => {
      setIsSendingOTP(false);
      setShowOTPEntry(true);
      toast.success('Mã OTP xác minh đã được gửi tới email của bạn!');
    }, 1000);
  };

  const handleConfirmOTP = () => {
    if (otpCode.length < 4) {
      toast.error('Mã OTP xác thực không hợp lệ!');
      return;
    }

    setIsConfirmingOTP(true);
    setTimeout(() => {
      setIsConfirmingOTP(false);
      setIsEmailVerified(true);
      setShowOTPEntry(false);
      toast.success('Xác thực danh tính email thành công!');
    }, 1000);
  };

  const handleWithdrawMax = () => {
    setWithdrawInput(availableBalance.toFixed(2));
  };

  const handleWithdrawSubmit = () => {
    const amount = parseFloat(withdrawInput);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Vui lòng điền số tiền rút hợp lệ!');
      return;
    }
    if (amount > availableBalance) {
      toast.error('Số dư hoa hồng khả dụng không đủ!');
      return;
    }

    setIsSubmittingWithdraw(true);
    setTimeout(() => {
      setIsSubmittingWithdraw(false);
      setAvailableBalance((prev) => prev - amount);
      setPendingBalance((prev) => prev + amount);
      setWithdrawInput('');

      // Generate a realistic transaction hash
      const hex = '0123456789abcdef';
      let randomHash = '0x';
      for (let i = 0; i < 64; i++) {
        randomHash += hex[Math.floor(Math.random() * 16)];
      }

      // Add dynamic pending record to top of history
      const nextIndex = history.length + 1;
      const newId = `wd-${String(nextIndex).padStart(3, '0')}`;
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const newRecord: WithdrawalRecord = {
        id: newId,
        amount: amount,
        date: dateStr,
        method: 'EVM',
        status: 'Đang xử lý',
        txHash: randomHash,
        fee: 0
      };

      setHistory((prev) => [newRecord, ...prev]);
      toast.success('Gửi yêu cầu rút tiền thành công! Phiếu lệnh đang được xử lý.');

      // Dynamic completion effect: change status from 'Đang xử lý' to 'Thành công' after 5 seconds
      setTimeout(() => {
        setHistory((prevList) =>
          prevList.map((rec) => {
            if (rec.id === newId) {
              return { ...rec, status: 'Thành công' };
            }
            return rec;
          })
        );

        // Deduct from pending balance and add to completed withdrawn total
        setPendingBalance((prev) => Math.max(0, prev - amount));
        setWithdrawnTotal((prev) => prev + amount);

        toast.info(`Phiếu lệnh ${newId} đã được phê duyệt thành công!`);
      }, 5000);
    }, 1500);
  };

  const handleCopyHash = (hash?: string) => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    toast.success('Đã sao chép mã giao dịch (TxHash)!');
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2
    }).format(val);
  };

  const truncateHash = (hash?: string) => {
    if (!hash) return 'N/A';
    return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
  };

  return (
    <PageContainer
      pageTitle='Cấu Hình Tài Khoản & Tài Chính'
      pageDescription='Cài đặt phân mục ví rút hoa hồng tự động, xác minh mã kiểm soát OTP và thanh khoản.'
    >
      <div className='w-full space-y-6 animate-in fade-in duration-300 select-none text-sm'>
        {/* Main Grid Layout (5-7 Column Ratio) */}
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'>
          {/* ================= LEFT COLUMN (lg:col-span-5) ================= */}
          {/* Combined compact settings card containing Wallet, Email, and Withdrawal controls */}
          <div className='lg:col-span-5'>
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden flex flex-col h-full'>
              <div className='absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse' />

              <CardHeader className='pb-4 border-b border-border/20 shrink-0'>
                <div className='flex items-center gap-3'>
                  <div className='size-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-lg shadow-primary/5'>
                    <IconSettings className='size-5.5' />
                  </div>
                  <div className='space-y-0.5'>
                    <CardTitle className='text-base font-black text-foreground'>
                      Thiết Lập Tài Khoản & Tài Chính
                    </CardTitle>
                    <CardDescription className='text-xs text-muted-foreground leading-normal'>
                      Cài đặt ví nhận, xác thực Email OTP và gửi yêu cầu rút tiền đại lý.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className='p-6 space-y-6 flex-1 flex flex-col justify-between'>
                {/* Upper portion: Wallet Address and Email settings */}
                <div className='space-y-5'>
                  {/* SECTION 1: Cấu hình Ví EVM */}
                  <div className='space-y-2.5 pb-5 border-b border-border/10'>
                    <div className='flex items-center gap-2 text-emerald-400'>
                      <IconWallet className='size-4.5' />
                      <span className='text-xs font-black uppercase tracking-wider'>
                        Địa Chỉ Ví Nhận Doanh Khấu
                      </span>
                    </div>
                    <div className='flex items-stretch gap-2.5'>
                      <input
                        type='text'
                        value={walletAddress}
                        onChange={(e) => setWalletAddress(e.target.value)}
                        className='flex-1 bg-muted/20 border border-border/50 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500/40 transition-all leading-none'
                        placeholder='0x...'
                      />
                      <Button
                        onClick={handleSaveWallet}
                        disabled={isSavingWallet}
                        className='h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-black font-black text-sm gap-1.5 shrink-0 transition-all leading-none shadow-md shadow-emerald-500/10'
                      >
                        {isSavingWallet ? (
                          <IconLoader2 className='size-4 animate-spin' />
                        ) : (
                          <IconDeviceFloppy className='size-4' />
                        )}
                        <span>Lưu ví</span>
                      </Button>
                    </div>
                  </div>

                  {/* SECTION 2: Xác Thực Email */}
                  <div className='space-y-2.5 pb-5 border-b border-border/10'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2 text-blue-400'>
                        <IconMail className='size-4.5' />
                        <span className='text-xs font-black uppercase tracking-wider'>
                          Xác Thực Danh Tính Qua Mail
                        </span>
                      </div>
                      <div>
                        {isEmailVerified ? (
                          <span className='px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm leading-none'>
                            <IconShieldCheck className='size-3 shrink-0' />
                            ĐÃ XÁC THỰC
                          </span>
                        ) : (
                          <span className='px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wider shadow-sm leading-none'>
                            CHƯA XÁC THỰC
                          </span>
                        )}
                      </div>
                    </div>

                    <div className='flex items-stretch gap-2.5'>
                      <input
                        type='email'
                        value={emailAddress}
                        disabled
                        className='flex-1 bg-muted/10 border border-border/30 rounded-xl px-3.5 py-2.5 text-sm font-bold text-muted-foreground/80 cursor-not-allowed leading-none'
                      />
                      {!isEmailVerified && !showOTPEntry && (
                        <Button
                          onClick={handleSendOTP}
                          disabled={isSendingOTP}
                          className='h-11 px-4.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-border/40 text-foreground font-black text-sm gap-1.5 shrink-0 transition-all leading-none'
                        >
                          {isSendingOTP ? (
                            <IconLoader2 className='size-4 animate-spin' />
                          ) : (
                            <IconSend className='size-3.5 text-primary' />
                          )}
                          <span>Xác thực</span>
                        </Button>
                      )}
                    </div>

                    {showOTPEntry && (
                      <div className='space-y-2.5 p-3.5 rounded-xl bg-muted/20 border border-border/40 animate-in slide-in-from-top-3 duration-200 mt-2.5'>
                        <label className='text-[10px] font-black text-muted-foreground uppercase tracking-widest block'>
                          NHẬP MÃ XÁC THỰC (OTP) GỬI QUA EMAIL
                        </label>
                        <div className='flex gap-2.5'>
                          <input
                            type='text'
                            value={otpCode}
                            onChange={(e) =>
                              setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            className='flex-1 bg-muted/30 border border-border/60 rounded-lg px-2.5 py-2 text-center text-sm font-black font-mono tracking-widest text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/40 transition-all'
                            placeholder='------'
                            maxLength={6}
                          />
                          <Button
                            onClick={handleConfirmOTP}
                            disabled={isConfirmingOTP}
                            className='px-4.5 rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-black text-sm gap-1.5'
                          >
                            {isConfirmingOTP ? (
                              <IconLoader2 className='size-3.5 animate-spin' />
                            ) : (
                              <IconCheck className='size-3.5' />
                            )}
                            Xác nhận
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Lower portion: Withdraw controls */}
                <div className='space-y-6 pt-5'>
                  <div className='flex items-center gap-2 text-amber-400'>
                    <IconCoin className='size-4.5' />
                    <span className='text-xs font-black uppercase tracking-wider'>
                      Yêu Cầu Rút Hoa Hồng Khả Dụng
                    </span>
                  </div>

                  {/* Balance Display Block: Split into 3 columns (Có thể rút, Chờ duyệt, Đã rút) */}
                  <div className='grid grid-cols-3 gap-2 sm:gap-2.5'>
                    {/* Box 1: Có thể rút */}
                    <div className='bg-emerald-500/[0.04] border border-emerald-500/25 hover:border-emerald-500/40 hover:bg-emerald-500/[0.07] p-3 rounded-2xl text-center space-y-1 relative overflow-hidden transition-all duration-200 flex flex-col justify-center shadow-lg shadow-emerald-500/[0.02] group/box1'>
                      <span className='text-[10px] font-black uppercase text-emerald-400 tracking-widest block leading-none transition-colors group-hover/box1:text-emerald-300'>
                        CÓ THỂ RÚT
                      </span>
                      <h3
                        className='text-sm sm:text-base font-black font-mono text-emerald-300 leading-none truncate select-text mt-1 transition-colors group-hover/box1:text-emerald-200'
                        title={formatCurrency(availableBalance)}
                      >
                        {formatCurrency(availableBalance)}
                      </h3>
                      <div className='absolute -bottom-6 -right-6 w-12 h-12 bg-emerald-500/10 rounded-full blur-xl pointer-events-none transition-all group-hover/box1:bg-emerald-500/20' />
                    </div>

                    {/* Box 2: Chờ duyệt */}
                    <div className='bg-amber-500/[0.04] border border-amber-500/25 hover:border-amber-500/40 hover:bg-amber-500/[0.07] p-3 rounded-2xl text-center space-y-1 relative overflow-hidden transition-all duration-200 flex flex-col justify-center shadow-lg shadow-amber-500/[0.02] group/box2'>
                      <span className='text-[10px] font-black uppercase text-amber-400 tracking-widest block leading-none transition-colors group-hover/box2:text-amber-300'>
                        CHỜ DUYỆT
                      </span>
                      <h3
                        className='text-sm sm:text-base font-black font-mono text-amber-300 leading-none truncate select-text mt-1 transition-colors group-hover/box2:text-amber-200'
                        title={formatCurrency(pendingBalance)}
                      >
                        {formatCurrency(pendingBalance)}
                      </h3>
                      <div className='absolute -bottom-6 -right-6 w-12 h-12 bg-amber-500/10 rounded-full blur-xl pointer-events-none transition-all group-hover/box2:bg-amber-500/20' />
                    </div>

                    {/* Box 3: Đã rút */}
                    <div className='bg-blue-500/[0.04] border border-blue-500/25 hover:border-blue-500/40 hover:bg-blue-500/[0.07] p-3 rounded-2xl text-center space-y-1 relative overflow-hidden transition-all duration-200 flex flex-col justify-center shadow-lg shadow-blue-500/[0.02] group/box3'>
                      <span className='text-[10px] font-black uppercase text-blue-400 tracking-widest block leading-none transition-colors group-hover/box3:text-blue-300'>
                        ĐÃ RÚT
                      </span>
                      <h3
                        className='text-sm sm:text-base font-black font-mono text-blue-300 leading-none truncate select-text mt-1 transition-colors group-hover/box3:text-blue-200'
                        title={formatCurrency(withdrawnTotal)}
                      >
                        {formatCurrency(withdrawnTotal)}
                      </h3>
                      <div className='absolute -bottom-6 -right-6 w-12 h-12 bg-blue-500/10 rounded-full blur-xl pointer-events-none transition-all group-hover/box3:bg-blue-500/20' />
                    </div>
                  </div>

                  {/* Input Field */}
                  <div className='space-y-3'>
                    <label className='text-xs font-black text-muted-foreground/80 uppercase tracking-widest leading-none block'>
                      LƯỢNG TIỀN ĐỀ NGHỊ RÚT (USD)
                    </label>
                    <div className='relative flex items-center'>
                      <input
                        type='number'
                        value={withdrawInput}
                        onChange={(e) => setWithdrawInput(e.target.value)}
                        className='w-full bg-muted/15 border border-border/50 rounded-2xl pl-4 pr-20 py-3.5 text-lg sm:text-xl font-mono font-black text-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/10 focus:border-amber-400 transition-all leading-none placeholder:text-muted-foreground/30'
                        placeholder='Điền số USD...'
                        min={0}
                      />
                      <button
                        onClick={handleWithdrawMax}
                        className='absolute right-3 bg-muted border border-border/60 hover:bg-muted/80 text-muted-foreground hover:text-foreground text-xs font-black px-2.5 py-1.5 rounded-lg transition-all font-mono leading-none shadow-sm'
                      >
                        MAX
                      </button>
                    </div>
                  </div>

                  {/* Submit withdrawal action button */}
                  <Button
                    onClick={handleWithdrawSubmit}
                    disabled={isSubmittingWithdraw}
                    className='w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-black font-black text-sm gap-1.5 shadow-md shadow-amber-400/10 transition-all'
                  >
                    {isSubmittingWithdraw ? (
                      <IconLoader2 className='size-4 animate-spin' />
                    ) : (
                      <IconCoin className='size-4' />
                    )}
                    Gửi Yêu Cầu Rút Tiền
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ================= RIGHT COLUMN (lg:col-span-7) ================= */}
          {/* Highly detailed ledger-style Withdrawal History displaying 10 recent transactions on 1 clean line */}
          <div className='lg:col-span-7'>
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden h-full flex flex-col'>
              <div className='absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse' />

              <CardHeader className='pb-4 border-b border-border/20 shrink-0'>
                <div className='flex items-center gap-3'>
                  <div className='size-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0 shadow-lg shadow-blue-500/5'>
                    <IconHistory className='size-5.5' />
                  </div>
                  <div className='space-y-0.5'>
                    <CardTitle className='text-base font-black text-foreground'>
                      Lịch Sử In Phiếu Lệnh Rút File & On-chain
                    </CardTitle>
                    <CardDescription className='text-xs text-muted-foreground'>
                      Chi tiết 10 giao dịch thanh khoản gần nhất, tối giản hóa và tích hợp trực tiếp
                      mã TxHash.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              {/* Minimized history rows (exactly 1 line per record, date omitted, optimized like standard txhash feed) */}
              <CardContent className='p-0 flex-1 overflow-y-auto max-h-[640px] custom-scrollbar divide-y divide-border/15'>
                {history.map((record) => (
                  <div
                    key={record.id}
                    className='flex items-center justify-between py-4 px-6 hover:bg-muted/15 transition-all duration-150 group gap-4 text-base'
                  >
                    {/* Segment A: ID Badge & Amount (Minimized Left side) */}
                    <div className='flex items-center gap-3 shrink-0'>
                      <span className='text-xs font-black font-mono px-2 py-1 rounded bg-muted border border-border/40 text-muted-foreground uppercase leading-none shadow-sm'>
                        {record.id}
                      </span>
                      <h4 className='font-black text-[#ff2e93] font-mono text-base leading-none shrink-0'>
                        -{formatCurrency(record.amount)}
                      </h4>
                    </div>

                    {/* Segment B: On-chain TxHash & Explorer Actions (Minimized Middle) */}
                    <div className='flex-1 flex items-center justify-center gap-2 min-w-0'>
                      {record.txHash && (
                        <div className='flex items-center gap-1.5 bg-muted/20 border border-border/40 px-3 py-1 rounded-xl hover:border-border/70 hover:bg-muted/30 transition-all text-sm shrink-0 shadow-sm'>
                          <span className='font-mono text-muted-foreground font-semibold'>
                            Hash:{' '}
                            <span className='text-foreground font-bold'>
                              {truncateHash(record.txHash)}
                            </span>
                          </span>

                          {/* Copy quick action */}
                          <button
                            onClick={() => handleCopyHash(record.txHash)}
                            title='Sao chép mã giao dịch'
                            className='p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-all shrink-0'
                          >
                            <IconCopy className='size-4' />
                          </button>

                          {/* Block Explorer action */}
                          <a
                            href={`https://bscscan.com/tx/${record.txHash}`}
                            target='_blank'
                            rel='noopener noreferrer'
                            title='Xem chi tiết trên BscScan'
                            className='p-0.5 text-blue-400 hover:text-blue-300 hover:bg-muted rounded transition-all shrink-0'
                          >
                            <IconExternalLink className='size-4' />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Segment C: Status Badge (Minimized Right side) */}
                    <div className='shrink-0 flex items-center justify-end'>
                      {record.status === 'Thành công' ? (
                        <span className='px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 leading-none shrink-0'>
                          <IconShieldCheck className='size-3.5 shrink-0' />
                          Thành công
                        </span>
                      ) : (
                        <span className='px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm animate-pulse leading-none shrink-0'>
                          <IconClock className='size-3.5 shrink-0' />
                          Đang xử lý
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
