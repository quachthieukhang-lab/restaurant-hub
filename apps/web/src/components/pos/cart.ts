import type { PosMenuItemDto } from "@restaurant-hub/shared";

/** Dòng món chưa gửi (giỏ tạm ở POS). Gửi lên API dưới dạng orderLineSchema. */
export interface CartLine {
  key: string;
  item: PosMenuItemDto;
  quantity: number;
  optionIds: number[];
  optionNames: string[];
  unitPrice: number;
  note?: string;
}

export function makeLine(item: PosMenuItemDto, optionIds: number[], note?: string): CartLine {
  const options = item.modifierGroups.flatMap((g) => g.options).filter((o) => optionIds.includes(o.id));
  return {
    key: `${item.id}:${[...optionIds].sort((a, b) => a - b).join(",")}:${note ?? ""}`,
    item,
    quantity: 1,
    optionIds,
    optionNames: options.map((o) => o.name),
    unitPrice: item.price + options.reduce((sum, o) => sum + o.extraPrice, 0),
    note,
  };
}

/** Thêm dòng; gộp số lượng nếu trùng món + tùy chọn + ghi chú. */
export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  if (!lines.some((l) => l.key === line.key)) return [...lines, line];
  return lines.map((l) => (l.key === line.key ? { ...l, quantity: l.quantity + 1 } : l));
}

export function changeQuantity(lines: CartLine[], key: string, delta: number): CartLine[] {
  return lines.map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0);
}

export function toOrderLines(lines: CartLine[]) {
  return lines.map((l) => ({ itemId: l.item.id, quantity: l.quantity, optionIds: l.optionIds, note: l.note }));
}

export function defaultOptionIds(item: PosMenuItemDto): number[] {
  return item.modifierGroups.flatMap((g) =>
    g.options
      .filter((o) => o.isDefault)
      .slice(0, g.maxSelect)
      .map((o) => o.id),
  );
}
