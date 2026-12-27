// Up to this many pages every number is shown
const MAX_FULL_PAGES = 7;

/** Page numbers to show: the first, the last and the neighbours of the current; null marks a gap. */
export function pageWindow(page: number, totalPages: number): (number | null)[] {
  if (totalPages <= MAX_FULL_PAGES) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const shown = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((n) => n >= 1 && n <= totalPages)
    .toSorted((a, b) => a - b);

  return shown.flatMap((n, i) => {
    const skipped = n - (shown[i - 1] ?? 0) - 1;
    if (skipped === 0) return [n];
    // A gap of one page is no shorter than its number
    return skipped === 1 ? [n - 1, n] : [null, n];
  });
}
