import type {
  AttendanceStatus,
  DiscountType,
  EmployeeStatus,
  KitchenStatus,
  MovementType,
  OrderStatus,
  OrderType,
  PaymentStatus,
  PurchaseStatus,
  ReservationStatus,
  TableStatus,
} from './status.js';

/** Tham chiếu gọn tới entity khác (id + tên hiển thị). */
export interface Ref {
  id: number;
  name: string;
}

// ===== D1 - Identity & Staff =====
export interface BranchDto {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  openTime: string;
  closeTime: string;
  isActive: boolean;
}

export interface PermissionDto {
  id: number;
  code: string;
  module: string;
  description: string | null;
}

export interface RoleDto {
  id: number;
  code: string;
  name: string;
  description: string | null;
  permissionIds: number[];
}

export interface EmployeeDto {
  id: number;
  code: string;
  fullName: string;
  phone: string;
  email: string;
  hireDate: string;
  hourlyRate: number;
  status: EmployeeStatus;
  branchId: number;
  branchName: string;
  roleId: number;
  roleName: string;
}

/** Mã quyền (bảng `permission`). ADMIN có tất cả. */
export type PermissionCode =
  | 'branch.manage'
  | 'employee.manage'
  | 'menu.manage'
  | 'order.create'
  | 'order.void'
  | 'kitchen.operate'
  | 'payment.collect'
  | 'payment.refund'
  | 'promotion.manage'
  | 'inventory.manage'
  | 'reservation.manage'
  | 'report.view';

/** Dữ liệu công khai cho trang giới thiệu nhà hàng (không cần đăng nhập). */
/** Kết quả khách tự đặt bàn trên landing (chờ nhà hàng xác nhận). */
export interface PublicReservationDto {
  id: number;
  branchName: string;
  arrivalTime: string;
  guestCount: number;
  status: 'PENDING';
}

export interface PublicHomeDto {
  branches: {
    id: number;
    name: string;
    address: string;
    phone: string | null;
    openTime: string;
    closeTime: string;
  }[];
  dishes: {
    id: number;
    name: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    categoryName: string;
  }[];
  /** Món đắt nhất (món "signature") cho khối nổi bật; không lặp lại trong `dishes`. */
  signatures: PublicHomeDto['dishes'];
}

/** Nhân viên đang đăng nhập, kèm danh sách quyền của vai trò. */
export interface AuthUserDto {
  id: number;
  code: string;
  fullName: string;
  email: string;
  branchId: number;
  branchName: string;
  roleCode: string;
  roleName: string;
  permissions: PermissionCode[];
}

export interface ShiftDto {
  id: number;
  branchId: number;
  name: string;
  startTime: string;
  endTime: string;
}

export interface AttendanceDto {
  id: number;
  employeeId: number;
  employeeName: string;
  shiftId: number;
  shiftName: string;
  workDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  note: string | null;
}

// ===== D2 - Table & Reservation =====
export interface CustomerDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  loyaltyPoints: number;
  membershipTier: string;
  createdAt: string;
}

export interface AreaDto {
  id: number;
  branchId: number;
  name: string;
  floor: number;
  isSmoking: boolean;
}

export interface TableDto {
  id: number;
  areaId: number;
  areaName: string;
  branchId: number;
  tableNumber: string;
  capacity: number;
  qrCode: string;
  status: TableStatus;
  /** Order đang mở trên bàn (nếu có). */
  openOrderId: number | null;
}

export interface ReservationDto {
  id: number;
  branchId: number;
  customerId: number;
  customerName: string;
  customerPhone: string;
  confirmedById: number | null;
  arrivalTime: string;
  guestCount: number;
  depositAmount: number;
  specialRequest: string | null;
  status: ReservationStatus;
  tables: { id: number; tableNumber: string }[];
  createdAt: string;
}

// ===== D3 - Menu =====
export interface CategoryDto {
  id: number;
  parentId: number | null;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ModifierOptionDto {
  id: number;
  groupId: number;
  name: string;
  extraPrice: number;
  isDefault: boolean;
}

export interface ModifierGroupDto {
  id: number;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: ModifierOptionDto[];
}

export interface MenuItemDto {
  id: number;
  categoryId: number;
  categoryName: string;
  sku: string;
  name: string;
  description: string | null;
  basePrice: number;
  imageUrl: string | null;
  prepTimeMin: number;
  kitchenStation: string;
  isCombo: boolean;
  isActive: boolean;
  modifierGroupIds: number[];
}

/** Món kèm giá thực tế tại một chi nhánh (dùng cho POS). */
export interface PosMenuItemDto extends MenuItemDto {
  price: number;
  isAvailable: boolean;
  modifierGroups: ModifierGroupDto[];
}

// ===== D4 - Order & Kitchen =====
export interface OrderItemModifierDto {
  optionId: number;
  name: string;
  extraPrice: number;
}

export interface OrderItemDto {
  id: number;
  itemId: number;
  itemName: string;
  kitchenStation: string;
  ticketId: number | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  note: string | null;
  kitchenStatus: KitchenStatus;
  voidReason: string | null;
  modifiers: OrderItemModifierDto[];
}

export interface OrderSummaryDto {
  id: number;
  code: string;
  branchId: number;
  tableId: number | null;
  tableNumber: string | null;
  customerId: number | null;
  customerName: string | null;
  employeeId: number;
  employeeName: string;
  orderType: OrderType;
  guestCount: number;
  subtotal: number;
  discountAmount: number;
  serviceCharge: number;
  taxAmount: number;
  totalAmount: number;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
  closedAt: string | null;
}

export interface PaymentDto {
  id: number;
  orderId: number;
  methodId: number;
  methodName: string;
  employeeId: number;
  employeeName: string;
  amount: number;
  tipAmount: number;
  refundedAmount: number;
  transactionRef: string | null;
  status: PaymentStatus;
  paidAt: string | null;
}

export interface OrderDetailDto extends OrderSummaryDto {
  items: OrderItemDto[];
  payments: PaymentDto[];
  promotions: { promotionId: number; code: string; discountApplied: number }[];
  paidAmount: number;
  balanceDue: number;
  invoiceId: number | null;
}

export interface KitchenTicketDto {
  id: number;
  orderId: number;
  orderCode: string;
  tableNumber: string | null;
  kitchenStation: string;
  ticketNumber: number;
  sentAt: string;
  completedAt: string | null;
  items: OrderItemDto[];
}

// ===== D5 - Payment & Promotion =====
export interface PaymentMethodDto {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
}

export interface PromotionDto {
  id: number;
  code: string;
  name: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
  /** Món được áp; rỗng = áp cho cả đơn. */
  itemIds: number[];
}

export interface InvoiceDto {
  id: number;
  orderId: number;
  invoiceNumber: string;
  taxCode: string | null;
  companyName: string | null;
  vatAmount: number;
  issuedAt: string;
}

export interface LoyaltyTransactionDto {
  id: number;
  customerId: number;
  orderId: number | null;
  points: number;
  txType: string;
  createdAt: string;
}

// ===== D6 - Inventory & Purchasing =====
export interface IngredientDto {
  id: number;
  code: string;
  name: string;
  unit: string;
  costPerUnit: number;
  shelfLifeDays: number | null;
  isActive: boolean;
}

export interface SupplierDto {
  id: number;
  name: string;
  taxCode: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  isActive: boolean;
}

export interface InventoryDto {
  branchId: number;
  ingredientId: number;
  ingredientCode: string;
  ingredientName: string;
  unit: string;
  quantityOnHand: number;
  minStock: number;
  reorderQuantity: number;
  isLow: boolean;
  updatedAt: string;
}

export interface RecipeLineDto {
  ingredientId: number;
  ingredientName: string;
  unit: string;
  quantityRequired: number;
  wasteRate: number;
}

export interface StockMovementDto {
  id: number;
  branchId: number;
  ingredientId: number;
  ingredientName: string;
  unit: string;
  employeeId: number;
  employeeName: string;
  movementType: MovementType;
  quantity: number;
  referenceType: string | null;
  referenceId: number | null;
  note: string | null;
  createdAt: string;
}

export interface PurchaseItemDto {
  ingredientId: number;
  ingredientName: string;
  unit: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
  expiryDate: string | null;
}

export interface PurchaseOrderDto {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  branchId: number;
  employeeId: number;
  employeeName: string;
  expectedDate: string | null;
  totalAmount: number;
  status: PurchaseStatus;
  createdAt: string;
  receivedAt: string | null;
  items: PurchaseItemDto[];
}

// ===== Dashboard =====
export interface DashboardDto {
  date: string;
  revenue: number;
  paidOrders: number;
  openOrders: number;
  guests: number;
  averageTicket: number;
  occupiedTables: number;
  totalTables: number;
  upcomingReservations: number;
  lowStockItems: number;
  topItems: { itemId: number; name: string; quantity: number; revenue: number }[];
  revenueByHour: { hour: number; revenue: number }[];
}
