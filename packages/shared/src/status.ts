// Union trạng thái dùng chung. Chỉ là type: mảng giá trị runtime (zod enum, label UI)
// được khai báo ở từng app vì package này không build ra JS.

export type OrderStatus = 'OPEN' | 'IN_PROGRESS' | 'SERVED' | 'PAID' | 'CANCELLED';

export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';

export type KitchenStatus = 'PENDING' | 'SENT' | 'PREPARING' | 'READY' | 'SERVED' | 'VOID';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';

export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SEATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type EmployeeStatus = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export type DiscountType = 'PERCENT' | 'FIXED';

export type PurchaseStatus = 'DRAFT' | 'SUBMITTED' | 'RECEIVED' | 'CANCELLED';

export type MovementType = 'PURCHASE_IN' | 'SALE_OUT' | 'ADJUSTMENT' | 'WASTE';

export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT';

export type LoyaltyTxType = 'EARN' | 'REDEEM' | 'ADJUST';
