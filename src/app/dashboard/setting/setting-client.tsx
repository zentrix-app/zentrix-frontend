'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useCreatePayoutWallet,
  useCreateWithdrawal,
  usePayoutWallets,
  useWalletBalances,
  useWithdrawalsHistory
} from '@/features/wallet/api/queries';
import { AddPayoutWalletModal } from '@/features/wallet/components/add-payout-wallet-modal';
import { WithdrawalModal } from '@/features/wallet/components/withdrawal-modal';
import { EVM_ADDRESS_REGEX } from '@/features/wallet/schemas';
import { toast } from 'sonner';

function formatCurrency(val: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  }).format(val);
}

function truncateHash(hash?: string) {
  if (!hash) return 'N/A';
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

export function SettingClient() {
  // --- Data Queries ---
  const { data: balances } = useWalletBalances();
  const { data: wallets = [] } = usePayoutWallets();
  const { data: history = [] } = useWithdrawalsHistory();

  const availableBalance = balances?.availableBalance ?? 0;
  const pendingBalance = balances?.pendingBalance ?? 0;

  // --- Left Column States & Mutations ---
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];
  const [walletAddress, setWalletAddress] = React.useState('');
  const createPayoutWallet = useCreatePayoutWallet();
  const createWithdrawal = useCreateWithdrawal();

  React.useEffect(() => {
    if (defaultWallet && !walletAddress) {
      setWalletAddress(defaultWallet.address);
    }
  }, [defaultWallet, walletAddress]);

  // Email verification mock states
  const [emailAddress] = React.useState('user1234@gmail.com');
  const [isEmailVerified, setIsEmailVerified] = React.useState(false);
  const [isSendingOTP, setIsSendingOTP] = React.useState(false);
  const [showOTPEntry, setShowOTPEntry] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState('');
  const [isConfirmingOTP, setIsConfirmingOTP] = React.useState(false);

  // Quick withdrawal input state
  const [withdrawInput, setWithdrawInput] = React.useState('');
  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);
  const [addWalletModalOpen, setAddWalletModalOpen] = React.useState(false);

  // --- Handlers ---
  const handleSaveWallet = async () => {
    const trimmed = walletAddress.trim();
    if (!trimmed) {
      toast.error('Địa chỉ ví không được để trống!');
      return;
    }
    if (!EVM_ADDRESS_REGEX.test(trimmed)) {
      toast.error('Địa chỉ ví EVM không đúng định dạng (0x...)!');
      return;
    }

    try {
      await createPayoutWallet.mutateAsync({
        chainType: 'EVM',
        address: trimmed,
        isDefault: true
      });
      toast.success('Đã lưu địa chỉ ví EVM nhận doanh khấu thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu ví';
      toast.error(msg);
    }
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

  const handleWithdrawSubmit = async () => {
    const amount = parseFloat(withdrawInput);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Vui lòng điền số tiền rút hợp lệ!');
      return;
    }
    if (amount < 10) {
      toast.error('Số tiền rút tối thiểu là $10.00!');
      return;
    }
    if (amount > availableBalance) {
      toast.error('Số dư hoa hồng khả dụng không đủ!');
      return;
    }
    if (!defaultWallet) {
      toast.error('Vui lòng cài đặt ví nhận tiền trước khi rút!');
      setAddWalletModalOpen(true);
      return;
    }

    try {
      await createWithdrawal.mutateAsync({
        amount,
        payoutWalletId: defaultWallet.id
      });
      setWithdrawInput('');
      toast.success(`Đã tạo lệnh rút $${amount.toLocaleString()} thành công!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi gửi yêu cầu rút tiền';
      toast.error(msg);
    }
  };

  const handleCopyHash = (hash?: string) => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    toast.success('Đã sao chép mã giao dịch (TxHash)!');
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
          <div className='lg:col-span-5'>
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden flex flex-col h-full'>
              <div className='absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse' />

              <CardHeader className='pb-4 border-b border-border/20 shrink-0'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-3'>
                    <div className='size-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-lg shadow-primary/5'>
                      <Icons.settings className='size-5.5' />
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
                  <AddPayoutWalletModal
                    open={addWalletModalOpen}
                    onOpenChange={setAddWalletModalOpen}
                  />
                </div>
              </CardHeader>

              <CardContent className='p-6 space-y-6 flex-1 flex flex-col justify-between'>
                {/* Upper portion: Wallet Address and Email settings */}
                <div className='space-y-5'>
                  {/* SECTION 1: Cấu hình Ví EVM */}
                  <div className='space-y-2.5 pb-5 border-b border-border/10'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2 text-emerald-400'>
                        <Icons.wallet className='size-4.5' />
                        <span className='text-xs font-black uppercase tracking-wider'>
                          Địa Chỉ Ví Nhận (Mặc định)
                        </span>
                      </div>
                      {wallets.length > 1 && (
                        <span className='text-xs text-muted-foreground'>
                          {wallets.length} ví đã lưu
                        </span>
                      )}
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
                        disabled={createPayoutWallet.isPending}
                        className='h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-black font-black text-sm gap-1.5 shrink-0 transition-all leading-none shadow-md shadow-emerald-500/10'
                      >
                        {createPayoutWallet.isPending ? (
                          <Icons.spinner className='size-4 animate-spin' />
                        ) : (
                          <Icons.deviceFloppy className='size-4' />
                        )}
                        <span>Lưu ví</span>
                      </Button>
                    </div>
                  </div>

                  {/* SECTION 2: Xác Thực Email */}
                  <div className='space-y-2.5 pb-5 border-b border-border/10'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2 text-blue-400'>
                        <Icons.mail className='size-4.5' />
                        <span className='text-xs font-black uppercase tracking-wider'>
                          Xác Thực Danh Tính Qua Mail
                        </span>
                      </div>
                      <div>
                        {isEmailVerified ? (
                          <span className='px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm leading-none'>
                            <Icons.shieldCheck className='size-3 shrink-0' />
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
                            <Icons.spinner className='size-4 animate-spin' />
                          ) : (
                            <Icons.send className='size-3.5 text-primary' />
                          )}
                          <span>Xác thực</span>
                        </Button>
                      )}
                    </div>

                    {showOTPEntry && (
                      <div className='space-y-2.5 p-3.5 rounded-xl bg-muted/20 border border-border/40 animate-in slide-in-from-top-3 duration-200 mt-2.5'>
                        <label
                          htmlFor='otp-code-input'
                          className='text-[10px] font-black text-muted-foreground uppercase tracking-widest block'
                        >
                          NHẬP MÃ XÁC THỰC (OTP) GỬI QUA EMAIL
                        </label>
                        <div className='flex gap-2.5'>
                          <input
                            id='otp-code-input'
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
                              <Icons.spinner className='size-3.5 animate-spin' />
                            ) : (
                              <Icons.check className='size-3.5' />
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
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-2 text-amber-400'>
                      <Icons.coin className='size-4.5' />
                      <span className='text-xs font-black uppercase tracking-wider'>
                        Yêu Cầu Rút Hoa Hồng Khả Dụng
                      </span>
                    </div>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => setWithdrawModalOpen(true)}
                      className='text-xs font-bold text-muted-foreground hover:text-foreground h-7'
                    >
                      Mở Form Chi Tiết
                    </Button>
                  </div>

                  {/* Balance Display Block */}
                  <div className='grid grid-cols-2 gap-2 sm:gap-2.5'>
                    {/* Box 1: Chờ duyệt */}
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

                    {/* Box 2: Có thể rút */}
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
                  </div>

                  {/* Input Field */}
                  <div className='space-y-3'>
                    <label
                      htmlFor='withdraw-amount-input'
                      className='text-xs font-black text-muted-foreground/80 uppercase tracking-widest leading-none block'
                    >
                      LƯỢNG TIỀN MUỐN RÚT (USD)
                    </label>
                    <div className='relative flex items-center'>
                      <input
                        id='withdraw-amount-input'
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
                    disabled={createWithdrawal.isPending}
                    className='w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-500 active:bg-amber-600 text-black font-black text-sm gap-1.5 shadow-md shadow-amber-400/10 transition-all'
                  >
                    {createWithdrawal.isPending ? (
                      <Icons.spinner className='size-4 animate-spin' />
                    ) : (
                      <Icons.coin className='size-4' />
                    )}
                    Gửi Yêu Cầu Rút Tiền
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ================= RIGHT COLUMN (lg:col-span-7) ================= */}
          <div className='lg:col-span-7'>
            <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden h-full flex flex-col'>
              <div className='absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse' />

              <CardHeader className='pb-4 border-b border-border/20 shrink-0'>
                <div className='flex items-center gap-3'>
                  <div className='size-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0 shadow-lg shadow-blue-500/5'>
                    <Icons.history className='size-5.5' />
                  </div>
                  <div className='space-y-0.5'>
                    <CardTitle className='text-base font-black text-foreground'>
                      Lịch Sử In Phiếu Lệnh Rút File & On-chain
                    </CardTitle>
                    <CardDescription className='text-xs text-muted-foreground'>
                      Chi tiết các giao dịch thanh khoản thực tế, tích hợp trực tiếp mã TxHash.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              {/* History rows rendered from React Query state */}
              <CardContent className='p-0 flex-1 overflow-y-auto max-h-[640px] custom-scrollbar divide-y divide-border/15'>
                {history.length === 0 ? (
                  <div className='p-8 text-center text-muted-foreground'>
                    Chưa có lịch sử giao dịch rút tiền nào.
                  </div>
                ) : (
                  history.map((record) => (
                    <div
                      key={record.id}
                      className='flex items-center justify-between py-4 px-6 hover:bg-muted/15 transition-all duration-150 group gap-4 text-base'
                    >
                      {/* Segment A: ID Badge & Amount */}
                      <div className='flex items-center gap-3 shrink-0'>
                        <span className='text-xs font-black font-mono px-2 py-1 rounded bg-muted border border-border/40 text-muted-foreground uppercase leading-none shadow-sm'>
                          {record.id}
                        </span>
                        <h4 className='font-black text-[#ff2e93] font-mono text-base leading-none shrink-0'>
                          -{formatCurrency(record.amount)}
                        </h4>
                      </div>

                      {/* Segment B: On-chain TxHash & Explorer Actions */}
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
                              <Icons.copy className='size-4' />
                            </button>

                            {/* Block Explorer action */}
                            <a
                              href={`https://etherscan.io/tx/${record.txHash}`}
                              target='_blank'
                              rel='noopener noreferrer'
                              title='Xem chi tiết trên Explorer'
                              className='p-0.5 text-blue-400 hover:text-blue-300 hover:bg-muted rounded transition-all shrink-0'
                            >
                              <Icons.externalLink className='size-4' />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Segment C: Status Badge */}
                      <div className='shrink-0 flex items-center justify-end'>
                        {record.status === 'CONFIRMED' ? (
                          <span className='px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 leading-none shrink-0'>
                            <Icons.shieldCheck className='size-3.5 shrink-0' />
                            Thành công
                          </span>
                        ) : record.status === 'BROADCAST' ? (
                          <span className='px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm animate-pulse leading-none shrink-0'>
                            <Icons.clock className='size-3.5 shrink-0' />
                            Đang xử lý
                          </span>
                        ) : record.status === 'FAILED' ? (
                          <span className='px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm leading-none shrink-0'>
                            <Icons.alertCircle className='size-3.5 shrink-0' />
                            Thất bại
                          </span>
                        ) : (
                          <span className='px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm leading-none shrink-0'>
                            <Icons.clock className='size-3.5 shrink-0' />
                            Chờ duyệt
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Detail Withdrawal Modal */}
      <WithdrawalModal
        availableBalance={availableBalance}
        open={withdrawModalOpen}
        onOpenChange={setWithdrawModalOpen}
      />
    </PageContainer>
  );
}
