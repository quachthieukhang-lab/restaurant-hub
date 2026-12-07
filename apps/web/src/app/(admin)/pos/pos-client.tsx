"use client";

import type { OrderDetailDto, OrderItemDto, PosMenuItemDto, TableDto } from "@restaurant-hub/shared";
import { useState } from "react";
import { addLine, type CartLine, changeQuantity, makeLine, toOrderLines } from "@/components/pos/cart";
import { ItemOptionsModal } from "@/components/pos/item-options-modal";
import { MenuGrid } from "@/components/pos/menu-grid";
import { OrderPanel } from "@/components/pos/order-panel";
import { PaymentModal } from "@/components/pos/payment-modal";
import { type Target, TablePicker } from "@/components/pos/table-picker";
import { useSession } from "@/components/shell/session-context";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useApi, useApiList } from "@/hooks/use-api";
import { apiSend, qs } from "@/lib/api-client";

const TABLE_REFRESH_MS = 15_000;

export default function PosPage() {
  const { branch, employee } = useSession();
  const branchId = branch?.id;
  const tables = useApiList<TableDto>(`/tables${qs({ branchId, limit: 200 })}`, TABLE_REFRESH_MS);
  const menu = useApiList<PosMenuItemDto>(`/menu/pos${qs({ branchId })}`);
  const { run, pending } = useAction();

  const [target, setTarget] = useState<Target | null>(null);
  const [takeawayOrderId, setTakeawayOrderId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [guestCount, setGuestCount] = useState(2);
  const [picking, setPicking] = useState<PosMenuItemDto | null>(null);
  /** Order đang thanh toán: ghim lại vì bàn mất openOrderId ngay khi đơn PAID. */
  const [payingOrderId, setPayingOrderId] = useState<number | null>(null);

  // Bàn lấy bản mới nhất từ danh sách (để thấy order vừa mở).
  const liveTable = target?.kind === "table" ? (tables.items.find((t) => t.id === target.table.id) ?? target.table) : null;
  const openOrderId = target?.kind === "takeaway" ? takeawayOrderId : (liveTable?.openOrderId ?? null);
  const orderId = payingOrderId ?? openOrderId;
  const order = useApi<OrderDetailDto>(orderId ? `/orders/${orderId}` : null);

  const selectTarget = (next: Target) => {
    setTarget(next);
    setCart([]);
    if (next.kind === "takeaway") setTakeawayOrderId(null);
    if (next.kind === "table") setGuestCount(Math.min(next.table.capacity, 2));
  };

  const pick = (item: PosMenuItemDto) => {
    if (item.modifierGroups.length) setPicking(item);
    else setCart((lines) => addLine(lines, makeLine(item, [])));
  };

  const refresh = () => {
    tables.reload();
    order.reload();
  };

  const send = () =>
    run(async () => {
      if (!employee || !branchId || !target) return;
      let id = openOrderId;
      if (!id) {
        const created = await apiSend<OrderDetailDto>("POST", "/orders", {
          branchId,
          employeeId: employee.id,
          tableId: liveTable?.id ?? null,
          orderType: target.kind === "takeaway" ? "TAKEAWAY" : "DINE_IN",
          guestCount,
          items: toOrderLines(cart),
        });
        id = created?.id ?? null;
        if (target.kind === "takeaway") setTakeawayOrderId(id);
      } else if (cart.length) {
        await apiSend("POST", `/orders/${id}/items`, { employeeId: employee.id, items: toOrderLines(cart) });
      }
      if (id) await apiSend("POST", `/orders/${id}/send-to-kitchen`, { employeeId: employee.id });
      setCart([]);
      refresh();
    }, "Đã gửi món xuống bếp");

  const voidItem = (item: OrderItemDto, reason: string) =>
    run(async () => {
      if (!employee || !orderId) return;
      await apiSend("POST", `/orders/${orderId}/items/${item.id}/void`, { employeeId: employee.id, reason });
      order.reload();
    }, `Đã hủy ${item.itemName}`);

  const closePayment = () => {
    if (order.data?.status === "PAID" && target?.kind === "takeaway") setTakeawayOrderId(null);
    setPayingOrderId(null);
    tables.reload();
  };

  const title = target?.kind === "takeaway" ? "Đơn mang đi" : liveTable ? `Bàn ${liveTable.tableNumber}` : "Chọn bàn";

  if (tables.error || menu.error) {
    return <ErrorState message={tables.error ?? menu.error ?? ""} onRetry={refresh} />;
  }
  if (tables.loading || menu.loading) return <Loading />;

  return (
    <>
      <PageHeader eyebrow="Vận hành" title="Bán hàng" description="Chọn bàn, gọi món, gửi bếp và thu tiền." />
      <div className="grid gap-6 xl:grid-cols-[220px_minmax(0,1fr)_360px]">
        <Card className="h-fit p-4">
          <TablePicker tables={tables.items} selected={target} onSelect={selectTarget} />
        </Card>

        <div>
          {target ? (
            <MenuGrid items={menu.items} onPick={pick} />
          ) : (
            <EmptyState title="Chọn bàn hoặc “Mang đi”" description="Đơn của bàn đang có khách sẽ được mở lại để gọi thêm." />
          )}
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          {target && (
            <OrderPanel
              title={title}
              order={order.data}
              cart={cart}
              guestCount={guestCount}
              busy={pending}
              onGuestCount={setGuestCount}
              onQuantity={(key, delta) => setCart((lines) => changeQuantity(lines, key, delta))}
              onSend={send}
              onPay={() => setPayingOrderId(orderId)}
              onVoid={voidItem}
            />
          )}
        </div>
      </div>

      {picking && (
        <ItemOptionsModal
          item={picking}
          onClose={() => setPicking(null)}
          onConfirm={(optionIds, note) => {
            setCart((lines) => addLine(lines, makeLine(picking, optionIds, note)));
            setPicking(null);
          }}
        />
      )}
      {payingOrderId && order.data && employee && (
        <PaymentModal order={order.data} employeeId={employee.id} onClose={closePayment} onChanged={order.reload} />
      )}
    </>
  );
}
