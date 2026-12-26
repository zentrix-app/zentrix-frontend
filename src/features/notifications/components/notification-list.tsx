import { Icons } from '@/components/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';
import type { NotificationGroup } from '../groups';
import { NotificationRow } from './notification-row';

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];

export function NotificationListSkeleton() {
  return (
    <div aria-busy='true'>
      <SkeletonLine className='mx-3 mb-1.5 h-[17px] w-20' />
      <div className='flex flex-col gap-1'>
        {SKELETON_ROWS.map((row) => (
          <div key={row} className='flex items-start gap-3 px-3 py-3'>
            <Skeleton className='size-8 shrink-0 rounded-[10px]' />
            <div className='min-w-0 flex-1'>
              <SkeletonLine className='w-44' />
              <SkeletonLine className='h-[18px] w-full' />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationListEmpty({ message }: { message: string }) {
  return (
    <div className='text-z-muted flex flex-col items-center gap-2 py-14 text-[13px]'>
      <Icons.zBell size={28} className='opacity-50' />
      {message}
    </div>
  );
}

interface NotificationGroupsProps {
  groups: Array<NotificationGroup & { title: string }>;
  onOpen: (id: string) => void;
}

export function NotificationGroups({ groups, onOpen }: NotificationGroupsProps) {
  return groups.map((group) => (
    <section key={group.key} aria-label={group.title}>
      <div className='text-z-muted mb-1.5 px-3 text-[11px] font-semibold tracking-[0.06em] uppercase'>
        {group.title}
      </div>
      <div className='flex flex-col gap-1'>
        {group.items.map((n) => (
          <NotificationRow key={n.id} notification={n} onOpen={onOpen} />
        ))}
      </div>
    </section>
  ));
}
