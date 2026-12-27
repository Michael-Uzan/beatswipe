// Fixed locale so the same quiz reads the same on every server: 1500000 → "1,500,000".
export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}
