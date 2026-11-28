import { KBarResults, useMatches } from 'kbar';
import { useTranslations } from 'next-intl';
import ResultItem from './result-item';

export default function RenderResults() {
  const t = useTranslations('portal');
  const { results, rootActionId } = useMatches();

  if (results.length === 0) {
    return (
      <div className='text-muted-foreground px-6 py-8 text-center text-sm'>
        {t('search.noResults')}
      </div>
    );
  }

  return (
    <KBarResults
      items={results}
      onRender={({ item, active }) =>
        typeof item === 'string' ? (
          <div className='text-muted-foreground px-4 py-2 text-sm uppercase'>{item}</div>
        ) : (
          <ResultItem action={item} active={active} currentRootActionId={rootActionId ?? ''} />
        )
      }
    />
  );
}
