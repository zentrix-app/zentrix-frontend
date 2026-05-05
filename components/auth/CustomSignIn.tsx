'use client';

import * as React from 'react';
import { useSignIn } from '@clerk/nextjs/legacy';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/lib/constants/routes';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

interface CustomSignInProps {
  redirectUrl?: string;
  onSuccess?: (sessionId: string) => void;
  onError?: (error: string) => void;
}

export default function CustomSignIn({
  redirectUrl = ROUTES.DASHBOARD,
  onSuccess,
  onError,
}: CustomSignInProps) {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [emailAddress, setEmailAddress] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const router = useRouter();

  // Handle the submission of the sign-in form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;

    setLoading(true);
    setError('');

    try {
      const result = await signIn.create({
        identifier: emailAddress,
        password,
      });

      if (result.status === 'complete' && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        onSuccess?.(result.createdSessionId);
        router.push(redirectUrl);
      } else {
        console.log(result);
      }
    } catch (err: unknown) {
      const clerkError = err as { errors?: { longMessage?: string; message?: string }[] };
      const message =
        clerkError.errors?.[0]?.longMessage ??
        clerkError.errors?.[0]?.message ??
        'An unexpected error occurred. Please try again.';
      setError(message);
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[600px] w-full max-w-5xl overflow-hidden rounded-3xl bg-[#0a0a0a]/80 border border-white/5 backdrop-blur-xl shadow-2xl shadow-green-500/10">
      {/* Left Side: Form */}
      <div className="flex w-full flex-col justify-center p-8 md:w-1/2 lg:p-12">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-8">
            <h1 className="text-2xl font-black tracking-tighter text-[#00FF00]">BACKCOM</h1>
          </div>

          <h2 className="text-3xl font-bold text-white mb-2">Đăng nhập</h2>
          <p className="text-gray-400 text-sm">Chào mừng trở lại! Vui lòng nhập thông tin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 ml-1">Địa chỉ Email</label>
            <input
              type="email"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              placeholder="Nhập địa chỉ email của bạn"
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-[#00FF00]/50 transition-all"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 ml-1">Mật khẩu</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu của bạn"
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-[#00FF00]/50 transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full bg-[#333] transition-colors">
                <input type="checkbox" className="sr-only peer" id="remember" />
                <div className="h-4 w-4 rounded-full bg-white transition-all peer-checked:translate-x-4 peer-checked:bg-[#00FF00] ml-0.5" />
              </div>
              <label htmlFor="remember" className="text-xs text-gray-400 cursor-pointer">
                Ghi nhớ đăng nhập
              </label>
            </div>
            <Link href="#" className="text-xs text-[#00FF00] hover:underline">
              Quên mật khẩu?
            </Link>
          </div>

          {error && <p className="text-red-500 text-xs px-1">{error}</p>}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-[#00FF00] hover:bg-[#00CC00] text-black font-bold py-6 rounded-xl text-lg transition-all active:scale-[0.98]"
          >
            {loading ? <Loader2 className="animate-spin mr-2" /> : 'Đăng nhập'}
          </Button>

          <div className="text-center mt-6">
            <p className="text-sm text-gray-400">
              Chưa có tài khoản?{' '}
              <Link href="/sign-up" className="text-[#00FF00] font-medium hover:underline">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </form>
      </div>

      {/* Right Side: Marketing */}
      <div className="hidden md:flex w-1/2 bg-[#0d0d0d] flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Subtle glow effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-green-500/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative w-80 h-80 mb-8 drop-shadow-[0_0_30px_rgba(34,197,94,0.3)]">
            <Image
              src="/bull-trader.png"
              alt="Bull Trader"
              fill
              className="object-contain"
              priority
            />
          </div>

          <h3 className="text-2xl font-bold text-white mb-2">Giao Dịch Thông Minh</h3>
          <p className="text-[#00FF00] font-medium mb-8">Với Backcom.io</p>

          <div className="w-full max-w-xs">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-4">
              ĐỐI TÁC CỦA CÁC SÀN GIAO DỊCH HÀNG ĐẦU
            </p>
            <div className="grid grid-cols-4 gap-4 opacity-40 grayscale contrast-125">
              <div className="flex items-center justify-center font-black text-xs text-white italic">
                BINANCE
              </div>
              <div className="flex items-center justify-center font-black text-xs text-white italic">
                OKX
              </div>
              <div className="flex items-center justify-center font-black text-xs text-white italic">
                BYBIT
              </div>
              <div className="flex items-center justify-center font-black text-xs text-white italic">
                BingX
              </div>
            </div>
          </div>

          <div className="mt-12 text-center">
            <p className="text-[10px] text-gray-500 max-w-[200px] mx-auto leading-relaxed">
              Tham gia cùng hàng nghìn Smart Trader để nhận hoàn tiền trên mỗi giao dịch
            </p>
          </div>

          <div className="mt-8 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
            <div className="w-6 h-6 bg-[#00FF00] rounded flex items-center justify-center text-[10px] font-black text-black">
              C
            </div>
            <div className="flex flex-col items-start leading-none">
              <span className="text-[6px] text-gray-400 font-bold">POWERED BY</span>
              <span className="text-[8px] text-white font-black tracking-tighter">BACKCOM.IO</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
