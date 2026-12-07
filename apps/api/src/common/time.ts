/** Cột `@db.Time` của Prisma là Date (ngày 1970-01-01 UTC). API dùng chuỗi "HH:mm". */
export function timeToDate(time: string): Date {
  return new Date(`1970-01-01T${time}:00.000Z`);
}

export function dateToTime(date: Date): string {
  return date.toISOString().slice(11, 16);
}

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
