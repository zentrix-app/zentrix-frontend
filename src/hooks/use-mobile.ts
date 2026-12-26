import { useIsBelow } from './use-is-below';

const MOBILE_BREAKPOINT = 768;

export function useIsMobile(): boolean {
  return useIsBelow(MOBILE_BREAKPOINT);
}
