// 0x9f2c6e…a41e -> 0x9f2c…a41e
export function truncateHex(value: string, head = 4, tail = 4): string {
  if (value.length <= head + tail + 2) return value;
  return `${value.slice(0, head + 2)}…${value.slice(-tail)}`;
}

export function bscTxUrl(hash: string): string {
  return `https://bscscan.com/tx/${hash}`;
}
