import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { AuthUser } from '@/lib/auth';

export interface UserAvatarProfileProps {
  className?: string;
  showInfo?: boolean;
  showTier?: boolean;
  user:
    | AuthUser
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        tier?: string;
        imageUrl?: string;
        fullName?: string | null;
        emailAddresses?: Array<{ emailAddress: string }>;
      }
    | null;
}

function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'U';
}

export function UserAvatarProfile({
  className,
  showInfo = false,
  showTier = true,
  user
}: UserAvatarProfileProps) {
  const name =
    user?.name ||
    (user && 'fullName' in user && typeof user.fullName === 'string' ? user.fullName : '') ||
    'User';
  const email =
    user?.email ||
    (user &&
    'emailAddresses' in user &&
    Array.isArray(user.emailAddresses) &&
    user.emailAddresses[0]?.emailAddress
      ? user.emailAddresses[0].emailAddress
      : '') ||
    '';
  const tier = user?.tier || 'F2';
  const imageUrl =
    user && 'imageUrl' in user && typeof user.imageUrl === 'string' ? user.imageUrl : '';

  const initials = getInitials(name);

  return (
    <div className='flex items-center gap-2'>
      <Avatar className={className}>
        {imageUrl && <AvatarImage src={imageUrl} alt={name} />}
        <AvatarFallback className='rounded-lg bg-primary/10 text-primary font-medium'>
          {initials}
        </AvatarFallback>
      </Avatar>

      {showInfo && (
        <div className='grid flex-1 text-left text-sm leading-tight'>
          <div className='flex items-center gap-1.5'>
            <span className='truncate font-semibold'>{name}</span>
            {showTier && (
              <Badge variant='outline' className='h-4 px-1 text-[10px] font-bold shrink-0'>
                {tier}
              </Badge>
            )}
          </div>
          <span className='truncate text-xs text-muted-foreground'>{email}</span>
        </div>
      )}
    </div>
  );
}
