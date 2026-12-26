/**
 * Extends the tappable area of a small control to 44px on touch devices without changing its look.
 * Put positioning classes such as `absolute` after it in `cn()`.
 */
export const TOUCH_TARGET =
  'relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2';
