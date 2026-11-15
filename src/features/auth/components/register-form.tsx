'use client';

import React, { useState, useEffect } from 'react';
import { useAppAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';

export function RegisterForm() {
  const { register } = useAppAuth();
  const searchParams = useSearchParams();

  const initialRef = searchParams?.get('ref') || searchParams?.get('referral') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialRef ? initialRef.toUpperCase() : '');
  const [loading, setLoading] = useState(false);
  const [hasRefFromUrl, setHasRefFromUrl] = useState(Boolean(initialRef));

  useEffect(() => {
    const ref = searchParams?.get('ref') || searchParams?.get('referral');
    if (ref) {
      setReferralCode(ref.toUpperCase());
      setHasRefFromUrl(true);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        referralCode: referralCode.trim() || undefined
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='grid gap-6 w-full max-w-sm'>
      <div className='flex flex-col space-y-2 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>Đăng Ký Tài Khoản</h1>
        <p className='text-sm text-muted-foreground'>Tạo tài khoản mới trên nền tảng Zentrix</p>
      </div>

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='name'>Họ và Tên</Label>
          <Input
            id='name'
            type='text'
            placeholder='Nguyen Van A'
            required
            disabled={loading}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='email'>Email</Label>
          <Input
            id='email'
            type='email'
            placeholder='name@example.com'
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='password'>Mật Khẩu</Label>
          <Input
            id='password'
            type='password'
            placeholder='Ít nhất 8 ký tự'
            required
            minLength={8}
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Label htmlFor='referralCode'>Mã Giới Thiệu (Không bắt buộc)</Label>
            {hasRefFromUrl && (
              <span className='text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold'>
                Tự động điền từ link
              </span>
            )}
          </div>
          <Input
            id='referralCode'
            type='text'
            placeholder='VD: ABC12345'
            maxLength={8}
            disabled={loading}
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
          />
        </div>
        <Button type='submit' className='w-full' disabled={loading}>
          {loading && <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />}
          Đăng Ký
        </Button>
      </form>

      <div className='text-center text-sm text-muted-foreground'>
        Đã có tài khoản?{' '}
        <Link
          href={ROUTES.AUTH.SIGN_IN}
          className='underline underline-offset-4 hover:text-primary font-medium'
        >
          Đăng nhập
        </Link>
      </div>
    </div>
  );
}

export default RegisterForm;
