import { Prisma } from '../generated/prisma/client.js';

type Serialized<T> = T extends Prisma.Decimal
  ? number
  : T extends Date
    ? string
    : T extends (infer U)[]
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T;

/**
 * Chuyển row Prisma sang dạng JSON-friendly: Decimal → number, Date → ISO string.
 * Dùng trong `toDto` để response luôn trả số thay vì chuỗi Decimal.
 */
export function serialize<T>(value: T): Serialized<T> {
  if (value instanceof Prisma.Decimal) return value.toNumber() as Serialized<T>;
  if (value instanceof Date) return value.toISOString() as Serialized<T>;
  if (Array.isArray(value)) return value.map((item) => serialize(item)) as Serialized<T>;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, serialize(item)]),
    ) as Serialized<T>;
  }
  return value as Serialized<T>;
}

/** Date cột `@db.Date` → "YYYY-MM-DD". */
export function toDateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}
