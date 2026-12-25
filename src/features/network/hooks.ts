import * as React from 'react';
import { parseAsString, useQueryState, useQueryStates } from 'nuqs';

// `?node=` holds the selected tree node; absent = `defaultNode`, empty = nothing selected
export function useNetworkParams(defaultNode: string) {
  const parsers = React.useMemo(
    () => ({ node: parseAsString.withDefault(defaultNode) }),
    [defaultNode]
  );
  return useQueryStates(parsers, {
    history: 'push',
    shallow: true
  });
}

const searchParser = parseAsString.withDefault('').withOptions({ history: 'replace' });

// `?q=` is shared by the tree, the list and the export button
export function useNetworkSearch() {
  return useQueryState('q', searchParser);
}
