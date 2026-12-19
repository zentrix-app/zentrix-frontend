const HEX_PREFIX_LENGTH = 2;
const DEFAULT_VISIBLE_CHARS = 4;
const ELLIPSIS = '…';

// 0x9f2c6e…a41e -> 0x9f2c…a41e
export function truncateHex(
  value: string,
  head = DEFAULT_VISIBLE_CHARS,
  tail = DEFAULT_VISIBLE_CHARS
): string {
  if (value.length <= head + tail + HEX_PREFIX_LENGTH) return value;
  return `${value.slice(0, head + HEX_PREFIX_LENGTH)}${ELLIPSIS}${value.slice(-tail)}`;
}
