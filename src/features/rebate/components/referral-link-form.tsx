'use client';

import React, { useState } from 'react';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import * as z from 'zod';

const referralSchema = z.object({
  referralCode: z
    .string()
    .min(6, 'Mã giới thiệu phải có ít nhất 6 ký tự')
    .max(12, 'Mã giới thiệu không được dài quá 12 ký tự')
    .regex(/^[a-zA-Z0-9]+$/, 'Mã giới thiệu chỉ chứa chữ cái và số')
});

type ReferralFormValues = z.infer<typeof referralSchema>;

interface ReferralLinkFormProps {
  onLinkSuccess: (referralCode: string) => void;
}

export function ReferralLinkForm({ onLinkSuccess }: ReferralLinkFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useAppForm({
    defaultValues: { referralCode: '' } as ReferralFormValues,
    validators: { onSubmit: referralSchema },
    onSubmit: async ({ value }) => {
      setIsLoading(true);

      // Simulate API call to link F2 to F1
      setTimeout(() => {
        setIsLoading(false);
        const codeUpper = value.referralCode.toUpperCase();

        // Mock successful validation
        toast.success(`Liên kết đại lý thành công! Nhánh đại lý của bạn đã hoạt động.`);

        // Store in localStorage so it persists in the session for demo
        localStorage.setItem('zentrix_f2_referral_code', codeUpper);
        onLinkSuccess(codeUpper);
      }, 1500);
    }
  });

  const { FormTextField } = useFormFields<ReferralFormValues>();

  return (
    <Card className='bg-card border-border shadow-2xl overflow-hidden relative max-w-md mx-auto rounded-3xl'>
      {/* Background radial highlight */}
      <div className='absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10' />

      <CardHeader className='pb-4 text-center'>
        <div className='mx-auto size-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 text-primary animate-bounce'>
          <Icons.link className='size-8' />
        </div>
        <CardTitle className='text-2xl font-black tracking-tight text-foreground'>
          Yêu Cầu Nhập Mã Giới Thiệu
        </CardTitle>
        <CardDescription className='text-xs text-muted-foreground mt-2 leading-relaxed'>
          Nhập mã giới thiệu (Referral Code) của đại lý F1 để liên kết tài khoản của bạn vào hệ
          thống sàn.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form.AppForm>
          <form.Form className='space-y-6'>
            <FormTextField
              name='referralCode'
              label='Mã giới thiệu của F1'
              placeholder='Nhập mã giới thiệu (Ví dụ: ZENTRIXF1)'
              required
              disabled={isLoading}
              className='h-12 bg-muted/20 border-border text-center text-sm font-bold uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal rounded-xl'
            />

            <div className='space-y-3 pt-2'>
              <Button
                type='submit'
                disabled={isLoading}
                className='w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-primary/10'
              >
                {isLoading ? (
                  <Icons.spinner className='size-5 animate-spin' />
                ) : (
                  <>
                    <Icons.circleCheck className='size-5' />
                    Liên Kết Ngay
                  </>
                )}
              </Button>
              <p className='text-center text-[10px] text-muted-foreground/60 italic leading-snug'>
                * Liên kết mã đại lý giúp ghi nhận Volume giao dịch cá nhân và đảm bảo các điều kiện
                hoàn phí tự động.
              </p>
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  );
}
