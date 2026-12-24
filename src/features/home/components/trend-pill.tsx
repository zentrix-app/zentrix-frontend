import { ZPill } from '@/components/zentrix/primitives';

interface TrendPillProps {
  text: string;
  className?: string;
}

/** The arrow and colour follow the sign of the text, e.g. "-4.5%". */
export function TrendPill({ text, className }: TrendPillProps) {
  const falling = text.startsWith('-');
  return (
    <ZPill tone={falling ? 'down' : 'up'} className={className}>
      {falling ? '▼' : '▲'} {text}
    </ZPill>
  );
}
