'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  usePayoutWallets,
  useWalletBalances,
  useWithdrawalsHistory
} from '@/features/wallet/api/queries';
import { AddPayoutWalletModal } from '@/features/wallet/components/add-payout-wallet-modal';
import { WithdrawalModal } from '@/features/wallet/components/withdrawal-modal';
import { PayoutWalletSection } from './components/payout-wallet-section';
import { EmailSecuritySection } from './components/email-security-section';
import { QuickWithdrawalSection } from './components/quick-withdrawal-section';
import { WithdrawalHistorySection } from './components/withdrawal-history-section';

export function SettingClient() {
  const { data: balances } = useWalletBalances();
  const { data: wallets = [] } = usePayoutWallets();
  const { data: history = [] } = useWithdrawalsHistory();

  const availableBalance = balances?.availableBalance ?? 0;
  const pendingBalance = balances?.pendingBalance ?? 0;
  const defaultWallet = wallets.find((w) => w.isDefault) || wallets[0];

  const [withdrawModalOpen, setWithdrawModalOpen] = React.useState(false);
  const [addWalletModalOpen, setAddWalletModalOpen] = React.useState(false);

  return (
    <PageContainer
      pageTitle='Cấu Hình Tài Khoản & Tài Chính'
      pageDescription='Cài đặt phân mục ví rút hoa hồng tự động, xác minh mã kiểm soát OTP và thanh khoản.'
    >
      <div className='w-full space-y-6 animate-in fade-in duration-300 select-none text-sm'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'>
          {/* LEFT COLUMN: Settings & Withdrawal */}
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
                <div className='space-y-5'>
                  <PayoutWalletSection wallets={wallets} defaultWallet={defaultWallet} />
                  <EmailSecuritySection />
                </div>

                <QuickWithdrawalSection
                  availableBalance={availableBalance}
                  pendingBalance={pendingBalance}
                  defaultWallet={defaultWallet}
                  onOpenDetailModal={() => setWithdrawModalOpen(true)}
                  onOpenAddWalletModal={() => setAddWalletModalOpen(true)}
                />
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN: Withdrawal History */}
          <div className='lg:col-span-7'>
            <WithdrawalHistorySection history={history} />
          </div>
        </div>
      </div>

      <WithdrawalModal
        availableBalance={availableBalance}
        open={withdrawModalOpen}
        onOpenChange={setWithdrawModalOpen}
      />
    </PageContainer>
  );
}
