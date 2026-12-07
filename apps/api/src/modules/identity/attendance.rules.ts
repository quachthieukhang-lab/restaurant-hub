import type { AttendanceStatus } from '@restaurant-hub/shared';

export const LATE_GRACE_MINUTES = 10;

/**
 * Đi muộn nếu check-in sau giờ bắt đầu ca + thời gian ân hạn.
 * Giờ ca ("HH:mm") là giờ địa phương của nhà hàng, so với giờ địa phương của server.
 */
export function resolveAttendanceStatus(
  checkIn: Date,
  shiftStart: string,
  graceMinutes = LATE_GRACE_MINUTES,
): AttendanceStatus {
  const [hours, minutes] = shiftStart.split(':').map(Number);
  const checkInMinutes = checkIn.getHours() * 60 + checkIn.getMinutes();
  return checkInMinutes > hours * 60 + minutes + graceMinutes ? 'LATE' : 'PRESENT';
}

/** Ngày làm việc (00:00 UTC của ngày địa phương) để lưu vào cột @db.Date. */
export function toWorkDate(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}
