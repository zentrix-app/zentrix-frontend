'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/icons';
import { UserAvatarProfile } from './user-avatar-profile';
import { useAppUser, useAppAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export function UserNav() {
  const { user } = useAppUser();
  const { signOut } = useAppAuth();
  const router = useRouter();

  if (!user) {
    return null;
  }

  const handleCopyReferral = async () => {
    if (!user.referralCode) return;
    const referralLink = `${window.location.origin}/auth/sign-up?ref=${user.referralCode}`;
    try {
      await navigator.clipboard.writeText(referralLink);
      toast.success('Đã sao chép link giới thiệu!');
    } catch {
      toast.error('Không thể sao chép link giới thiệu');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='relative h-8 w-8 rounded-full'>
          <UserAvatarProfile user={user} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-64' align='end' sideOffset={10} forceMount>
        <DropdownMenuLabel className='font-normal'>
          <div className='flex flex-col space-y-1.5'>
            <div className='flex items-center justify-between gap-2'>
              <p className='text-sm leading-none font-medium truncate'>{user.name}</p>
              <Badge variant='outline' className='text-[10px] font-bold shrink-0'>
                {user.tier}
              </Badge>
            </div>
            <p className='text-muted-foreground text-xs leading-none truncate'>{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
            <Icons.profile className='mr-2 h-4 w-4' />
            <span>Hồ sơ</span>
          </DropdownMenuItem>
          {user.referralCode && (
            <DropdownMenuItem onClick={handleCopyReferral} className='cursor-pointer'>
              <Icons.copy className='mr-2 h-4 w-4' />
              <span className='truncate'>Sao chép link giới thiệu ({user.referralCode})</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut()}
          className='cursor-pointer text-destructive focus:text-destructive'
        >
          <Icons.logout className='mr-2 h-4 w-4' />
          <span>Đăng xuất</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
