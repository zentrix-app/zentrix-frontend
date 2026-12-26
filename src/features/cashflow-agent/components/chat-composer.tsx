import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { useAppForm } from '@/components/ui/tanstack-form';
import { ZButton, zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

interface ChatComposerProps {
  isSending: boolean;
  onSend: (message: string) => void;
}

export function ChatComposer({ isSending, onSend }: ChatComposerProps) {
  const t = useTranslations('cashflowAgent.chat');
  const form = useAppForm({
    defaultValues: { message: '' },
    onSubmit: ({ value }) => {
      const message = value.message.trim();
      if (!message || isSending) return;
      form.reset();
      onSend(message);
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className='flex gap-2'
    >
      <form.AppField name='message'>
        {(field) => (
          <>
            <input
              type='text'
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder={t('placeholder')}
              aria-label={t('placeholder')}
              disabled={isSending}
              className={cn(zFieldClass, 'h-10 flex-1 text-[13.5px]')}
            />
            <ZButton
              type='submit'
              variant='primary'
              size='md'
              aria-label={t('send')}
              disabled={isSending || !field.state.value.trim()}
              className='h-10 shrink-0 px-4'
            >
              {isSending ? (
                <Icons.spinner size={15} className='animate-spin' />
              ) : (
                <Icons.zSend size={15} />
              )}
            </ZButton>
          </>
        )}
      </form.AppField>
    </form>
  );
}
