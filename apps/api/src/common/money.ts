/**
 * Tiền tính bằng VND, làm tròn tới đồng. Dùng number trong tính toán
 * (đủ chính xác tới ~9e15) và lưu Decimal(14,2) trong DB.
 */
export function roundMoney(value: number): number {
  return Math.round(value);
}

export function toNumber(value: { toString(): string } | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value.toString());
}
