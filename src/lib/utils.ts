import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format month integer (YYYYMM) to display string (YYYY-MM)
 */
export function formatMonth(month: number): string {
  const year = Math.floor(month / 100)
  const m = month % 100
  return `${year}-${String(m).padStart(2, '0')}`
}
