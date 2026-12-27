import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';

interface AskAiButtonProps {
  // What the question is about; completes the accessible name
  topic: string;
  onClick: () => void;
}

export function AskAiButton({ topic, onClick }: AskAiButtonProps) {
  const t = useTranslations('cashflowAgent.actions');
  const label = t('ask', { topic });
  return (
    <ZButton
      variant='soft'
      size='sm'
      className='w-8 px-0 pointer-coarse:w-11'
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Icons.zAiAgent size={14} />
    </ZButton>
  );
}
