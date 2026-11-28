interface HighlightTextProps {
  text: string;
  query?: string;
}

/** Wraps the first case-insensitive occurrence of `query` in a `<mark>`. */
export function HighlightText({ text, query }: HighlightTextProps) {
  const trimmed = query?.trim();
  if (!trimmed) return <>{text}</>;

  const matchIndex = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (matchIndex === -1) return <>{text}</>;

  const matchEnd = matchIndex + trimmed.length;
  return (
    <>
      {text.slice(0, matchIndex)}
      <mark className='bg-amber-400/30 text-foreground rounded-xs px-0.5 font-semibold'>
        {text.slice(matchIndex, matchEnd)}
      </mark>
      {text.slice(matchEnd)}
    </>
  );
}
