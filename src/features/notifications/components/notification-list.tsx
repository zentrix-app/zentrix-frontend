import { Icons } from '@/components/icons';
import type { NotificationGroup } from '../groups';
import { NotificationRow } from './notification-row';

const SKELETON_ROWS = [0, 1, 2];

export function NotificationListSkeleton() {
  return (
    <div className='flex flex-col gap-2 p-2'>
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          className='bg-z-surface-sub border-z-line flex h-16 animate-pulse items-center rounded-xl border'
        />
      ))}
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
