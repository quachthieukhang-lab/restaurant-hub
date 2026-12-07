# Restaurant Hub

Hệ thống quản lý nhà hàng, monorepo pnpm gồm:

| Path | Mô tả |
|------|-------|
| `apps/api` | REST API NestJS 12 (ESM, Prisma 7 + PostgreSQL, Zod validation, Vitest) |
| `apps/web` | Next.js 16 (App Router, Tailwind v4, Cache Components) |
| `packages/shared` | Type dùng chung giữa api và web (chỉ có type, dùng `import type`) |
| `docs/restaurant-erd.drawio` | ERD gốc: 6 domain, 39 bảng (mở bằng app.diagrams.net) |

## Yêu cầu

- Node >= 24, pnpm 12
- Docker (để chạy PostgreSQL local)

## Chạy local

```bash
pnpm install
docker compose up -d                      # PostgreSQL ở localhost:5432
cp apps/api/.env.example apps/api/.env    # nếu chưa có
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @restaurant-hub/api db:generate
pnpm --filter @restaurant-hub/api db:migrate  # áp migration (prisma/migrations)
pnpm --filter @restaurant-hub/api db:seed     # dữ liệu mẫu "Saffron House" (bỏ qua nếu DB đã có chi nhánh)
pnpm dev                                   # api :4000, web :3000
```

- API: http://localhost:4000/api (health: `/api/health`)
- Web: http://localhost:3000 (landing nhà hàng), khu nhân viên tại `/login`

## Đăng nhập & phân quyền

- `apps/api/.env` cần `AUTH_SECRET` (>= 32 ký tự) để ký cookie phiên; thiếu thì API không khởi động.
- Tài khoản demo: `nv001@saffronhouse.example` … `nv007@saffronhouse.example`, mật khẩu = `SEED_EMPLOYEE_PASSWORD`
  (đặt trước khi seed). DB đã seed từ trước khi có đăng nhập: chạy `pnpm --filter @restaurant-hub/api db:reset-passwords`.
- Quyền lấy từ bảng `role_permission`. Mọi API cần đăng nhập (trừ `/health`, `/auth/login`, `/public/*`);
  route GET mở cho mọi nhân viên, route ghi cần quyền khai báo bằng `@WritePermission` / `@RequirePermission`.
- `employeeId` trong body luôn bị API ghi đè bằng người đang đăng nhập (trừ chấm công hộ ở `/attendance`).

| Vai trò | Trang thấy được |
|---|---|
| Quản trị | Tất cả, đổi được chi nhánh |
| Quản lý | Mọi trang trừ Nhân sự |
| Thu ngân | Bán hàng, Sơ đồ bàn, Đặt bàn, Đơn hàng, Khách hàng |
| Phục vụ | Bán hàng, Sơ đồ bàn, Đặt bàn, Đơn hàng, Khách hàng |
| Bếp | Màn hình bếp, Kho |

**Không có Docker?** Dùng Postgres local của Prisma thay cho `docker compose`:

```bash
cd apps/api
npx prisma dev --name restaurant-hub --detach   # in ra DATABASE_URL (postgres://...@localhost:<port>/...)
# đặt DATABASE_URL đó vào apps/api/.env, rồi chạy db:migrate, db:seed như trên
```

Seed tạo 7 nhân viên với mật khẩu lấy từ `SEED_EMPLOYEE_PASSWORD`; nếu không đặt, mật khẩu được sinh ngẫu nhiên và không in ra.
Hiện **chưa có đăng nhập**: web chọn "nhân viên thao tác" ở thanh trên, và API nhận `employeeId` trong body.

## Scripts (ở root)

| Lệnh | Việc |
|------|------|
| `pnpm dev` | Chạy api + web song song |
| `pnpm dev:api` / `pnpm dev:web` | Chạy riêng từng app |
| `pnpm build` / `pnpm test` / `pnpm lint` / `pnpm typecheck` | Chạy cho mọi package |

## Kiến trúc API

```
apps/api/
├── prisma/schema.prisma        # 39 model theo ERD, tên bảng/cột DB giữ snake_case
├── prisma.config.ts            # Prisma 7: datasource URL lấy từ DATABASE_URL
└── src/
    ├── main.ts                 # nạp .env, CORS, listen
    ├── configure-app.ts        # prefix /api, validation pipe, exception filter (dùng chung với e2e)
    ├── common/                 # envelope ApiResponse, pagination, AllExceptionsFilter
    ├── prisma/                 # PrismaModule (global) + PrismaService
    ├── health/                 # GET /api/health
    └── modules/
        ├── crud/               # CrudService + createCrudController dùng chung (list có page/limit/q)
        ├── identity/ reservation/ menu/
        └── order/ payment/ inventory/
```

Mọi response đều theo envelope `{ success, data, error, meta? }`. Lỗi Prisma được map:
`P2002 → 409`, `P2003 → 400`, `P2025 → 404`.

### Domain → module

Mỗi domain trong ERD là một Nest module trong `src/modules/` (đều đã có):

| ERD | Module | Bảng |
|-----|--------|------|
| D1 Identity & Staff | `identity` | role, permission, role_permission, branch, employee, shift, attendance |
| D2 Table & Reservation | `reservation` | customer, area, restaurant_table, reservation, reservation_table |
| D3 Menu | `menu` | category, menu_item, branch_menu_item, modifier_group, modifier_option, menu_item_modifier_group, combo_item |
| D4 Order & Kitchen | `order` | orders, order_item, order_item_modifier, kitchen_ticket, order_status_log |
| D5 Payment & Promotion | `payment` | payment_method, payment, refund, invoice, promotion, order_promotion, promotion_item, loyalty_transaction |
| D6 Inventory & Purchasing | `inventory` | ingredient, recipe, inventory, supplier, purchase_order, purchase_item, stock_movement |

Các bảng append-only (`order_status_log`, `loyalty_transaction`, `stock_movement`): chỉ insert, không update/delete.

### Nghiệp vụ chính

| Luồng | Endpoint | Quy tắc |
|-------|----------|---------|
| Gọi món | `POST /orders`, `POST /orders/:id/items`, `POST /orders/:id/items/:orderItemId/void` | Giá luôn lấy từ DB (có giá riêng theo chi nhánh), kiểm tra tùy chọn bắt buộc; bàn phải trống và thuộc chi nhánh |
| Gửi bếp | `POST /orders/:id/send-to-kitchen`, `GET /kitchen/tickets` | Gom món theo trạm bếp thành phiếu; trừ kho theo công thức × (1 + hao hụt) |
| Tính tiền | (tự tính lại mỗi lần đổi món) | Phí dịch vụ 5% chỉ cho DINE_IN; VAT 8% trên (tiền chịu thuế + phí DV). Đổi qua env `ORDER_SERVICE_CHARGE_RATE` / `ORDER_VAT_RATE` |
| Thanh toán | `POST /orders/:id/promotions`, `POST /orders/:id/payments` | Cho trả nhiều lần; trả đủ → đơn PAID, bàn chuyển CLEANING, khách được floor(tổng / 10.000) điểm |
| Hóa đơn, hoàn tiền | `POST /orders/:id/invoice`, `POST /payments/:id/refunds` | Hóa đơn chỉ cho đơn PAID; hoàn tối đa số tiền còn hoàn được |
| Báo cáo | `GET /dashboard?branchId&date` | Doanh thu theo giờ, món bán chạy, bàn đang phục vụ |

## Web (apps/web)

Giao diện quản trị tông nâu (Playfair Display cho tiêu đề, Be Vietnam Pro cho nội dung), các trang nằm trong `src/app/(admin)/`:
bảng điều khiển, bán hàng (POS), màn hình bếp, sơ đồ bàn, đặt bàn, đơn hàng, thực đơn, kho & nhập hàng, khuyến mãi, khách hàng, nhân sự.

- Dữ liệu tải ở client qua `useApi` / `useApiList` (`src/hooks/use-api.tsx`). `AppShell` luôn render trang nhưng giữ các request lại (`FetchGate`) tới khi chọn xong chi nhánh.
- Chi nhánh và nhân viên thao tác lưu trong localStorage (`src/lib/session-store.ts`).
- Thông báo dùng toast, xác nhận dùng modal riêng (không dùng `alert` / `confirm`).

## Ghi chú về schema

Những điểm ERD chưa ghi rõ, base đang chọn như sau (sửa trong `schema.prisma` nếu khác ý):

- `order_item.ticket_id` cho phép null (món chưa gửi bếp).
- Các cột `status`/`*_type` để `String` như ERD, có default (`OPEN`, `PENDING`...). Khi chốt tập giá trị nên đổi sang enum.
- Tiền: `Decimal(14,2)`; số lượng nguyên liệu: `Decimal(12,3)`.
- Cascade delete chỉ áp dụng cho bảng con/bảng nối (order_item, reservation_table...), còn lại là restrict.
