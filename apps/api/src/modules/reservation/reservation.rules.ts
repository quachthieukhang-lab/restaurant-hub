import type { ReservationStatus } from '@restaurant-hub/shared';

/** Các bước chuyển trạng thái đặt bàn hợp lệ. */
const RESERVATION_TRANSITIONS: Record<ReservationStatus, readonly ReservationStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SEATED', 'CANCELLED', 'NO_SHOW'],
  SEATED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function canTransitionReservation(from: ReservationStatus, to: ReservationStatus): boolean {
  return RESERVATION_TRANSITIONS[from].includes(to);
}

/** Trạng thái còn "giữ chỗ" bàn, dùng khi kiểm tra trùng lịch. */
export const ACTIVE_RESERVATION_STATUSES: readonly ReservationStatus[] = ['PENDING', 'CONFIRMED', 'SEATED'];

/** Một lượt đặt bàn chiếm bàn trong khoảng này quanh giờ đến. */
export const RESERVATION_SLOT_MINUTES = 120;
