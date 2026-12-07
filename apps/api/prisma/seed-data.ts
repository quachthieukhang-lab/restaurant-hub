// Dữ liệu mẫu (hư cấu) cho môi trường dev. Được import bởi prisma/seed.ts.

export const PERMISSIONS: [
  code: string,
  module: string,
  description: string,
][] = [
  ['branch.manage', 'identity', 'Quản lý chi nhánh'],
  ['employee.manage', 'identity', 'Quản lý nhân viên'],
  ['menu.manage', 'menu', 'Quản lý thực đơn'],
  ['order.create', 'order', 'Tạo và sửa order'],
  ['order.void', 'order', 'Hủy món'],
  ['kitchen.operate', 'order', 'Thao tác màn hình bếp'],
  ['payment.collect', 'payment', 'Thu tiền'],
  ['payment.refund', 'payment', 'Hoàn tiền'],
  ['promotion.manage', 'payment', 'Quản lý khuyến mãi'],
  ['inventory.manage', 'inventory', 'Quản lý kho'],
  ['reservation.manage', 'reservation', 'Quản lý đặt bàn'],
  ['report.view', 'report', 'Xem báo cáo'],
];

export const ROLES: {
  code: string;
  name: string;
  permissions: string[] | 'all';
}[] = [
  { code: 'ADMIN', name: 'Quản trị', permissions: 'all' },
  {
    code: 'MANAGER',
    name: 'Quản lý',
    permissions: [
      'menu.manage',
      'order.create',
      'order.void',
      'payment.collect',
      'payment.refund',
      'promotion.manage',
      'inventory.manage',
      'reservation.manage',
      'report.view',
    ],
  },
  {
    code: 'CASHIER',
    name: 'Thu ngân',
    permissions: ['order.create', 'payment.collect', 'reservation.manage'],
  },
  {
    code: 'WAITER',
    name: 'Phục vụ',
    permissions: ['order.create', 'reservation.manage'],
  },
  {
    code: 'CHEF',
    name: 'Bếp',
    permissions: ['kitchen.operate', 'inventory.manage'],
  },
];

export const BRANCHES = [
  {
    name: 'Saffron House - Quận 1',
    address: '12 Lê Thánh Tôn, Bến Nghé, Quận 1, TP.HCM',
    phone: '028 3822 1234',
  },
  {
    name: 'Saffron House - Thảo Điền',
    address: '45 Xuân Thủy, Thảo Điền, TP. Thủ Đức',
    phone: '028 3744 5678',
  },
];

export const EMPLOYEES = [
  {
    code: 'NV001',
    fullName: 'Nguyễn Minh Anh',
    role: 'ADMIN',
    branch: 0,
    rate: 120_000,
  },
  {
    code: 'NV002',
    fullName: 'Trần Quốc Bảo',
    role: 'MANAGER',
    branch: 0,
    rate: 90_000,
  },
  {
    code: 'NV003',
    fullName: 'Lê Thu Hà',
    role: 'CASHIER',
    branch: 0,
    rate: 45_000,
  },
  {
    code: 'NV004',
    fullName: 'Phạm Gia Huy',
    role: 'WAITER',
    branch: 0,
    rate: 35_000,
  },
  {
    code: 'NV005',
    fullName: 'Võ Thanh Tâm',
    role: 'CHEF',
    branch: 0,
    rate: 70_000,
  },
  {
    code: 'NV006',
    fullName: 'Đỗ Khánh Linh',
    role: 'MANAGER',
    branch: 1,
    rate: 90_000,
  },
  {
    code: 'NV007',
    fullName: 'Bùi Đức Long',
    role: 'WAITER',
    branch: 1,
    rate: 35_000,
  },
];

export const SHIFTS = [
  { name: 'Ca sáng', start: '07:00', end: '15:00' },
  { name: 'Ca tối', start: '15:00', end: '23:00' },
];

export const AREAS: {
  name: string;
  floor: number;
  tables: [string, number][];
}[] = [
  {
    name: 'Sảnh chính',
    floor: 1,
    tables: [
      ['A01', 2],
      ['A02', 2],
      ['A03', 4],
      ['A04', 4],
      ['A05', 4],
      ['A06', 6],
    ],
  },
  {
    name: 'Sân vườn',
    floor: 1,
    tables: [
      ['G01', 4],
      ['G02', 4],
      ['G03', 6],
      ['G04', 8],
    ],
  },
  {
    name: 'Phòng VIP',
    floor: 2,
    tables: [
      ['V01', 10],
      ['V02', 12],
    ],
  },
];

export const CATEGORIES = [
  'Khai vị',
  'Món chính',
  'Lẩu',
  'Đồ uống',
  'Tráng miệng',
  'Signature',
];

export type ModifierKey = 'size' | 'ice' | 'spicy' | 'extra';

export const MODIFIER_GROUPS: {
  key: ModifierKey;
  name: string;
  min: number;
  max: number;
  options: [name: string, extraPrice: number, isDefault: boolean][];
}[] = [
  {
    key: 'size',
    name: 'Kích cỡ',
    min: 1,
    max: 1,
    options: [
      ['Nhỏ', 0, true],
      ['Vừa', 5_000, false],
      ['Lớn', 10_000, false],
    ],
  },
  {
    key: 'ice',
    name: 'Mức đá',
    min: 0,
    max: 1,
    options: [
      ['Bình thường', 0, true],
      ['Ít đá', 0, false],
      ['Không đá', 0, false],
    ],
  },
  {
    key: 'spicy',
    name: 'Độ cay',
    min: 0,
    max: 1,
    options: [
      ['Không cay', 0, true],
      ['Cay vừa', 0, false],
      ['Cay nhiều', 0, false],
    ],
  },
  {
    key: 'extra',
    name: 'Thêm',
    min: 0,
    max: 3,
    options: [
      ['Thêm trứng', 10_000, false],
      ['Thêm thịt', 25_000, false],
      ['Thêm rau', 5_000, false],
    ],
  },
];

export interface SeedMenuItem {
  sku: string;
  name: string;
  category: number;
  price: number;
  station: 'COLD' | 'HOT' | 'BAR' | 'DESSERT';
  prep: number;
  description: string;
  modifiers: ModifierKey[];
  /** [mã nguyên liệu, định lượng mỗi phần] */
  recipe: [string, number][];
}

export const MENU_ITEMS: SeedMenuItem[] = [
  {
    sku: 'KV01',
    name: 'Gỏi cuốn tôm thịt',
    category: 0,
    price: 65_000,
    station: 'COLD',
    prep: 8,
    description:
      'Bánh tráng cuốn tôm, thịt ba chỉ, bún và rau thơm, chấm tương đậu phộng.',
    modifiers: [],
    recipe: [
      ['NL-TOM', 0.08],
      ['NL-RAU', 0.05],
    ],
  },
  {
    sku: 'KV02',
    name: 'Chả giò rế',
    category: 0,
    price: 75_000,
    station: 'HOT',
    prep: 12,
    description: 'Chả giò rế giòn rụm nhân tôm cua.',
    modifiers: [],
    recipe: [['NL-TOM', 0.06]],
  },
  {
    sku: 'KV03',
    name: 'Gỏi ngó sen tôm thịt',
    category: 0,
    price: 89_000,
    station: 'COLD',
    prep: 10,
    description: 'Ngó sen giòn trộn tôm, thịt, đậu phộng rang.',
    modifiers: ['spicy'],
    recipe: [
      ['NL-TOM', 0.07],
      ['NL-RAU', 0.08],
    ],
  },
  {
    sku: 'MC01',
    name: 'Phở bò tái nạm',
    category: 1,
    price: 85_000,
    station: 'HOT',
    prep: 10,
    description: 'Nước dùng hầm xương 12 tiếng, bò tái nạm.',
    modifiers: ['size', 'extra'],
    recipe: [
      ['NL-BO', 0.15],
      ['NL-PHO', 0.2],
      ['NL-RAU', 0.03],
    ],
  },
  {
    sku: 'MC02',
    name: 'Bún chả Hà Nội',
    category: 1,
    price: 79_000,
    station: 'HOT',
    prep: 15,
    description: 'Chả nướng than hoa, nước mắm chua ngọt.',
    modifiers: ['extra'],
    recipe: [
      ['NL-HEO', 0.18],
      ['NL-RAU', 0.05],
    ],
  },
  {
    sku: 'MC03',
    name: 'Cơm tấm sườn bì chả',
    category: 1,
    price: 89_000,
    station: 'HOT',
    prep: 15,
    description: 'Sườn nướng mật ong, bì, chả trứng hấp.',
    modifiers: ['extra'],
    recipe: [
      ['NL-HEO', 0.2],
      ['NL-GAO', 0.15],
    ],
  },
  {
    sku: 'MC04',
    name: 'Cá kho tộ',
    category: 1,
    price: 145_000,
    station: 'HOT',
    prep: 25,
    description: 'Cá basa kho tộ đất, ăn kèm cơm trắng.',
    modifiers: ['spicy'],
    recipe: [['NL-GAO', 0.15]],
  },
  {
    sku: 'MC05',
    name: 'Bò lúc lắc',
    category: 1,
    price: 185_000,
    station: 'HOT',
    prep: 18,
    description: 'Thăn bò Úc xào lửa lớn, khoai tây chiên.',
    modifiers: [],
    recipe: [['NL-BO', 0.22]],
  },
  {
    sku: 'LA01',
    name: 'Lẩu Thái hải sản',
    category: 2,
    price: 389_000,
    station: 'HOT',
    prep: 25,
    description: 'Tôm, mực, nghêu, cá, nước lẩu chua cay.',
    modifiers: ['spicy'],
    recipe: [
      ['NL-TOM', 0.3],
      ['NL-RAU', 0.3],
    ],
  },
  {
    sku: 'LA02',
    name: 'Lẩu gà lá é',
    category: 2,
    price: 329_000,
    station: 'HOT',
    prep: 25,
    description: 'Gà ta, lá é Phú Yên, bún tươi.',
    modifiers: [],
    recipe: [['NL-RAU', 0.25]],
  },
  {
    sku: 'DU01',
    name: 'Cà phê sữa đá',
    category: 3,
    price: 39_000,
    station: 'BAR',
    prep: 5,
    description: 'Robusta pha phin, sữa đặc.',
    modifiers: ['size', 'ice'],
    recipe: [
      ['NL-CAPHE', 0.025],
      ['NL-SUA', 0.03],
    ],
  },
  {
    sku: 'DU02',
    name: 'Trà đào cam sả',
    category: 3,
    price: 49_000,
    station: 'BAR',
    prep: 5,
    description: 'Trà đen, đào ngâm, cam tươi, sả.',
    modifiers: ['size', 'ice'],
    recipe: [['NL-CAM', 0.1]],
  },
  {
    sku: 'DU03',
    name: 'Nước ép cam',
    category: 3,
    price: 45_000,
    station: 'BAR',
    prep: 5,
    description: 'Cam sành vắt tươi.',
    modifiers: ['ice'],
    recipe: [['NL-CAM', 0.35]],
  },
  {
    sku: 'TM01',
    name: 'Chè khúc bạch',
    category: 4,
    price: 45_000,
    station: 'DESSERT',
    prep: 5,
    description: 'Khúc bạch hạnh nhân, nhãn, vải.',
    modifiers: [],
    recipe: [['NL-SUA', 0.05]],
  },
  {
    sku: 'TM02',
    name: 'Bánh flan caramel',
    category: 4,
    price: 35_000,
    station: 'DESSERT',
    prep: 3,
    description: 'Flan trứng gà, caramel đắng nhẹ.',
    modifiers: [],
    recipe: [['NL-SUA', 0.04]],
  },
  {
    sku: 'SG01',
    name: 'Tôm hùm Alaska thermidor',
    category: 5,
    price: 2_890_000,
    station: 'HOT',
    prep: 25,
    description: 'Tôm hùm Alaska nướng sốt kem phô mai Gruyère, rau mầm và dầu nanh.',
    modifiers: [],
    recipe: [],
  },
  {
    sku: 'SG02',
    name: 'Bò Wagyu A5 áp chảo',
    category: 5,
    price: 2_450_000,
    station: 'HOT',
    prep: 20,
    description: 'Thăn Wagyu A5 Nhật áp chảo gang, rau củ nướng, muối hồng Himalaya.',
    modifiers: [],
    recipe: [],
  },
  {
    sku: 'SG03',
    name: 'Cua hoàng đế hấp bia',
    category: 5,
    price: 4_900_000,
    station: 'HOT',
    prep: 30,
    description: 'Chân cua hoàng đế Alaska hấp bia, bơ tỏi và chanh vàng. Phần 1,5 kg.',
    modifiers: [],
    recipe: [],
  },
  {
    sku: 'SG04',
    name: 'Mâm hải sản Hoàng gia',
    category: 5,
    price: 3_600_000,
    station: 'HOT',
    prep: 30,
    description: 'Sò điệp nướng phô mai, tôm sú, thịt cua, cá nướng: dành cho 4 người.',
    modifiers: [],
    recipe: [],
  },
  {
    sku: 'SG05',
    name: 'Vịt quay Bắc Kinh',
    category: 5,
    price: 1_680_000,
    station: 'HOT',
    prep: 35,
    description: 'Vịt quay da giòn lạng tại bàn, bánh tráng mỏng, hành boa-rô, sốt tương.',
    modifiers: [],
    recipe: [],
  },
  {
    sku: 'SG06',
    name: 'Cá mú đỏ hấp Hồng Kông',
    category: 5,
    price: 1_950_000,
    station: 'HOT',
    prep: 25,
    description: 'Cá mú đỏ nguyên con hấp xì dầu, gừng non và hành lá.',
    modifiers: [],
    recipe: [],
  },
];

/** [mã, tên, đơn vị, giá vốn/đơn vị, tồn tối thiểu, tồn ban đầu] */
export const INGREDIENTS: [string, string, string, number, number, number][] = [
  ['NL-BO', 'Thịt bò thăn', 'kg', 320_000, 5, 18],
  ['NL-HEO', 'Thịt heo / sườn', 'kg', 140_000, 5, 20],
  ['NL-TOM', 'Tôm sú', 'kg', 280_000, 3, 9],
  ['NL-PHO', 'Bánh phở tươi', 'kg', 25_000, 10, 30],
  ['NL-GAO', 'Gạo tấm', 'kg', 22_000, 10, 40],
  ['NL-RAU', 'Rau thơm các loại', 'kg', 40_000, 3, 2.5],
  ['NL-CAPHE', 'Cà phê Robusta', 'kg', 260_000, 1, 4],
  ['NL-SUA', 'Sữa đặc', 'kg', 70_000, 2, 6],
  ['NL-CAM', 'Cam sành', 'kg', 35_000, 5, 12],
];

export const SUPPLIERS = [
  {
    name: 'Công ty Thực phẩm Sài Gòn Xanh',
    taxCode: '0312345678',
    contactName: 'Chị Ngọc',
    phone: '0909 111 222',
    email: 'sales@saigonxanh.example',
    address: 'KCN Tân Bình, TP.HCM',
  },
  {
    name: 'Nông trại Rau sạch Đà Lạt',
    taxCode: '5801234567',
    contactName: 'Anh Phúc',
    phone: '0918 333 444',
    email: 'order@rausachdalat.example',
    address: 'Phường 8, Đà Lạt, Lâm Đồng',
  },
];

export const PAYMENT_METHODS: [code: string, name: string][] = [
  ['CASH', 'Tiền mặt'],
  ['CARD', 'Thẻ ngân hàng'],
  ['MOMO', 'Ví MoMo'],
  ['VNPAY', 'VNPay QR'],
  ['BANK', 'Chuyển khoản'],
];

/** [họ tên, SĐT, hạng, điểm] */
export const CUSTOMERS: [string, string, string, number][] = [
  ['Hoàng Mai Phương', '0901234567', 'GOLD', 1_250],
  ['Ngô Tuấn Kiệt', '0912345678', 'SILVER', 430],
  ['Đặng Bảo Ngọc', '0987654321', 'STANDARD', 85],
  ['Lý Hải Đăng', '0934567890', 'STANDARD', 0],
  ['Trịnh Thảo Vy', '0976543210', 'GOLD', 2_040],
];

/** Ảnh minh hoạ (Wikimedia Commons, xem apps/web/public/images/credits.json), phục vụ từ web app. */
export const MENU_IMAGES: Record<string, string> = {
  KV01: '/images/menu/goi-cuon.jpg',
  KV02: '/images/menu/cha-gio.jpg',
  KV03: '/images/menu/goi-ngo-sen.jpg',
  MC01: '/images/menu/pho-bo.jpg',
  MC02: '/images/menu/bun-cha.jpg',
  MC03: '/images/menu/com-tam.jpg',
  MC04: '/images/menu/ca-kho-to.jpg',
  MC05: '/images/menu/bo-luc-lac.jpg',
  LA01: '/images/menu/lau-thai.jpg',
  LA02: '/images/menu/lau-ga-la-e.jpg',
  DU01: '/images/menu/ca-phe-sua-da.jpg',
  DU02: '/images/menu/tra-dao.jpg',
  DU03: '/images/menu/nuoc-ep-cam.jpg',
  TM01: '/images/menu/che-khuc-bach.jpg',
  TM02: '/images/menu/banh-flan.jpg',
  SG01: '/images/menu/lobster.jpg',
  SG02: '/images/menu/wagyu.jpg',
  SG03: '/images/menu/king-crab.jpg',
  SG04: '/images/menu/seafood-tower.jpg',
  SG05: '/images/menu/peking-duck.jpg',
  SG06: '/images/menu/grouper.jpg',
};
