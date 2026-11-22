import * as React from 'react';
import { parseAsString, useQueryStates } from 'nuqs';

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
