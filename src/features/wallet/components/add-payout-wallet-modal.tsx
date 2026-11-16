'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useCreatePayoutWallet } from '../api/queries';
import { payoutWalletSchema } from '../schemas';
import { toast } from 'sonner';

interface AddPayoutWalletModalProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddPayoutWalletModal({
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen
}: AddPayoutWalletModalProps) {
  const t = useTranslations('wallet.addWalletModal');
  const tCommon = useTranslations('common');
  const tVal = useTranslations('wallet.validation');

  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen || setInternalOpen;

  const [address, setAddress] = React.useState('');
  const [isDefault, setIsDefault] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const createWallet = useCreatePayoutWallet();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = payoutWalletSchema.safeParse({ address, isDefault });
    if (!validation.success) {
      const issue = validation.error.issues[0]?.message;
      const errorMsg =
        issue === 'wallet.validation.addressRequired'
          ? tVal('addressRequired')
          : issue === 'wallet.validation.addressInvalid'
            ? tVal('addressInvalid')
            : issue || tCommon('error');
      setError(errorMsg);
      return;
    }

    try {
      await createWallet.mutateAsync({
        chainType: 'EVM',
        address: validation.data.address,
        isDefault: validation.data.isDefault
      });
      toast.success(t('successToast'));
      setAddress('');
      setIsDefault(false);
      setIsOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tCommon('error');
      toast.error(msg);
      setError(msg);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button variant='outline' size='sm' className='gap-2'>
            <Icons.add className='h-4 w-4' />
            {t('triggerBtn')}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className='sm:max-w-[440px]'>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>{t('description')}</DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 py-4'>
            <div className='grid gap-2'>
              <Label htmlFor='evm-address'>{t('addressLabel')}</Label>
              <Input
                id='evm-address'
                placeholder={t('addressPlaceholder')}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (error) setError(null);
                }}
                disabled={createWallet.isPending}
                className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {error && <p className='text-xs text-destructive'>{error}</p>}
            </div>

            <div className='flex items-center justify-between rounded-lg border p-3'>
              <div className='space-y-0.5'>
                <Label htmlFor='is-default' className='text-sm font-medium'>
                  {t('setDefaultLabel')}
                </Label>
                <p className='text-xs text-muted-foreground'>{t('setDefaultDesc')}</p>
              </div>
              <Switch
                id='is-default'
                checked={isDefault}
                onCheckedChange={setIsDefault}
                disabled={createWallet.isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='ghost'
              onClick={() => setIsOpen(false)}
              disabled={createWallet.isPending}
            >
              {tCommon('cancel')}
            </Button>
            <Button type='submit' disabled={createWallet.isPending} className='gap-2'>
              {createWallet.isPending ? (
                <>
                  <Icons.spinner className='h-4 w-4 animate-spin' />
                  {tCommon('saving')}
                </>
              ) : (
                <>
                  <Icons.check className='h-4 w-4' />
                  {t('submitBtn')}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
