import * as React from 'react';

type AnyProps = Record<string, unknown>;

/** Depth-first search over a React element tree (host and function elements, no rendering). */
export function findElements(
  node: React.ReactNode,
  predicate: (element: React.ReactElement<AnyProps>) => boolean
): React.ReactElement<AnyProps>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, predicate));
  if (!React.isValidElement<AnyProps>(node)) return [];
  const own = predicate(node) ? [node] : [];
  return [...own, ...findElements(node.props.children as React.ReactNode, predicate)];
}

export function findByType(node: React.ReactNode, type: string) {
  return findElements(node, (element) => element.type === type);
}

/** Fake t() that echoes the key (and params) so assertions stay locale independent. */
export function echoTranslator(namespace?: string) {
  return (key: string, params?: Record<string, unknown>): string => {
    const prefix = namespace ? `${namespace}.${key}` : key;
    return params ? `${prefix}${JSON.stringify(params)}` : prefix;
  };
}
