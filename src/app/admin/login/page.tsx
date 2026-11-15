'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@sim.local');
  const [password, setPassword] = useState('b36d7319c2e34c839fb22da0');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Vui lòng nhập đầy đủ Email và Mật khẩu Quản trị!');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        const msg = json?.error?.message || 'Đăng nhập Quản trị thất bại';
        toast.error(msg);
        return;
      }

      toast.success('Xác thực Super Admin thành công! Đang chuyển hướng...');
      router.push('/admin');
      router.refresh();
    } catch {
      toast.error('Lỗi kết nối tới máy chủ xác thực');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='min-h-screen w-full flex items-center justify-center p-4 bg-background relative overflow-hidden'>
      {/* Background glow effects */}
      <div className='absolute -top-40 -left-40 size-96 rounded-full bg-primary/10 blur-[120px] pointer-events-none' />
      <div className='absolute -bottom-40 -right-40 size-96 rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none' />

      <Card className='w-full max-w-md bg-card/60 border border-primary/20 shadow-2xl backdrop-blur-xl rounded-2xl relative overflow-hidden'>
        <div className='absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-emerald-400 to-primary' />

        <CardHeader className='space-y-2 text-center pb-6 pt-8'>
          <div className='mx-auto size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/10'>
            <Icons.shieldCheck className='size-6' />
          </div>
          <CardTitle className='text-2xl font-black uppercase tracking-tight text-foreground'>
            Zentrix Admin Console
          </CardTitle>
          <CardDescription className='text-xs text-muted-foreground'>
            Cổng quản trị cấp cao dành riêng cho Platform Operator & Super Admin
          </CardDescription>
        </CardHeader>

        <CardContent className='space-y-5 px-6 pb-8'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='space-y-1.5'>
              <label
                htmlFor='admin-email'
                className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
              >
                Email Quản Trị
              </label>
              <div className='relative'>
                <input
                  id='admin-email'
                  type='email'
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='admin@zentrix.io'
                  className='w-full bg-muted/20 border border-border/60 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <label
                htmlFor='admin-password'
                className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
              >
                Mật Khẩu Quản Trị
              </label>
              <div className='relative'>
                <input
                  id='admin-password'
                  type='password'
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='••••••••••••'
                  className='w-full bg-muted/20 border border-border/60 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all'
                />
              </div>
            </div>

            <div className='pt-2'>
              <Button
                type='submit'
                disabled={isLoading}
                className='w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm gap-2 shadow-lg shadow-primary/20 transition-all'
              >
                {isLoading ? (
                  <Icons.spinner className='size-4 animate-spin' />
                ) : (
                  <Icons.shieldCheck className='size-4' />
                )}
                <span>Xác Thực & Truy Cập Console</span>
              </Button>
            </div>
          </form>

          <div className='p-3 rounded-xl bg-muted/15 border border-border/30 text-[11px] text-muted-foreground space-y-1'>
            <div className='font-bold flex items-center gap-1.5 text-foreground'>
              <Icons.info className='size-3.5 text-primary' />
              <span>Môi trường cục bộ (Dev Environment):</span>
            </div>
            <p className='font-mono text-[10px] break-all text-muted-foreground'>
              Default Admin: <span className='text-primary font-bold'>admin@sim.local</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
