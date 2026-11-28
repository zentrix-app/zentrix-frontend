import type { FilterResult, HierarchyNode, NetworkTreeNode } from './tree-types';

function foldChar(char: string): string {
  return char
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

// Diacritic-free, lowercase; keeps one char per source char so indexes line up
export function foldForSearch(value: string): string {
  return Array.from(value.normalize('NFC'), (char) => foldChar(char).charAt(0) || char).join('');
}

export function normalizeQuery(query: string): string {
  return foldForSearch(query.trim());
}

// [start, end) of the match inside `text`, or null
export function matchRange(text: string, needle: string): [number, number] | null {
  if (!needle) return null;
  const index = foldForSearch(text).indexOf(needle);
  return index < 0 ? null : [index, index + needle.length];
}

export function nodeMatches(node: NetworkTreeNode, needle: string): boolean {
  if (matchRange(node.name, needle)) return true;
  if (node.keys.some((key) => matchRange(key, needle))) return true;
  return !!node.tier && node.tier.toLowerCase().includes(needle);
}

// Prunes the tree to matches plus their ancestor chains
export function filterHierarchy(roots: HierarchyNode[], needle: string): FilterResult {
  const matchedIds = new Set<string>();
  const ancestorIds = new Set<string>();

  function visit(node: HierarchyNode, ancestors: string[]): HierarchyNode | null {
    const self = nodeMatches(node, needle);
    if (self) {
      matchedIds.add(node.id);
      ancestors.forEach((id) => ancestorIds.add(id));
    }
    const path = [...ancestors, node.id];
    const children = node.children
      .map((child) => visit(child, path))
      .filter((child): child is HierarchyNode => child !== null);
    return self || children.length ? { ...node, children } : null;
  }

  const filtered = roots
    .map((root) => visit(root, []))
    .filter((root): root is HierarchyNode => root !== null);
  return { roots: filtered, matchedIds, ancestorIds };
}
