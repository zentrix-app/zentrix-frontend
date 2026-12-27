import { pruneHierarchy } from '@/lib/tree/hierarchy';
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

export function matchesAny(texts: string[], needle: string): boolean {
  return texts.some((text) => matchRange(text, needle));
}

export function nodeMatches(node: NetworkTreeNode, needle: string): boolean {
  if (matchesAny([node.name, ...node.keys], needle)) return true;
  return !!node.tier && node.tier.toLowerCase().includes(needle);
}

// Prunes the tree to matches plus their ancestor chains
export function filterHierarchy(roots: HierarchyNode[], needle: string): FilterResult {
  return pruneHierarchy<NetworkTreeNode>(roots, (node) => nodeMatches(node, needle));
}
