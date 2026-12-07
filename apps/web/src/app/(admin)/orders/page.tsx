"use client";

import type { OrderDetailDto, OrderSummaryDto } from "@restaurant-hub/shared";
import { useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { useSession } from "@/components/shell/session-context";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/card";
import { DateInput, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Loading } from "@/components/ui/states";
import type { Column } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { KITCHEN_STATUS, labelOf, ORDER_STATUS, ORDER_TYPE } from "@/lib/labels";

const COLUMNS: Column<OrderSummaryDto>[] = [
  { key: "code", header: "Mã đơn", render: (o) => <span className="font-medium">{o.code}</span> },
  { key: "time", header: "Thời gian", render: (o) => formatDateTime(o.createdAt) },
  { key: "where", header: "Bàn", render: (o) => (o.tableNumber ? `Bàn ${o.tableNumber}` : ORDER_TYPE[o.orderType]) },
  { key: "customer", header: "Khách", render: (o) => o.customerName ?? <span className="text-muted">Khách lẻ</span> },
  { key: "staff", header: "Nhân viên", render: (o) => o.employeeName },
  { key: "total", header: "Tổng tiền", align: "right", render: (o) => formatVnd(o.totalAmount) },
  { key: "status", header: "Trạng thái", render: (o) => <StatusBadge label={labelOf(ORDER_STATUS, o.status)} /> },
];

function Money({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between font-display text-lg font-semibold" : "flex justify-between text-sm text-muted"}>
      <span>{label}</span>
      <span className="tabular">{formatVnd(value)}</span>
    </div>
  );
}

function OrderDetail({ id }: { id: number }) {
  const { data: order } = useApi<OrderDetailDto>(`/orders/${id}`);
  if (!order) return <Loading />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <StatusBadge label={labelOf(ORDER_STATUS, order.status)} />
        <span>{order.code}</span>
        <span>· {formatDateTime(order.createdAt)}</span>
        <span>· {order.guestCount} khách</span>
        <span>· {order.employeeName}</span>
      </div>
      <ul className="divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-start gap-3 py-3 text-sm">
            <span className="w-7 font-semibold text-cocoa tabular">{i.quantity}×</span>
            <div className="flex-1">
              <p className={i.kitchenStatus === "VOID" ? "line-through opacity-60" : undefined}>{i.itemName}</p>
              {i.modifiers.length > 0 && <p className="text-xs text-muted">{i.modifiers.map((m) => m.name).join(", ")}</p>}
              {i.voidReason && <p className="text-xs text-brick">Hủy: {i.voidReason}</p>}
            </div>
            <StatusBadge label={labelOf(KITCHEN_STATUS, i.kitchenStatus)} />
            <span className="w-24 text-right tabular">{formatVnd(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-1">
        <Money label="Tạm tính" value={order.subtotal} />
        {order.discountAmount > 0 && (
          <Money label={`Giảm giá (${order.promotions.map((p) => p.code).join(", ")})`} value={-order.discountAmount} />
        )}
        <Money label="Phí phục vụ" value={order.serviceCharge} />
        <Money label="VAT" value={order.taxAmount} />
        <Money strong label="Tổng cộng" value={order.totalAmount} />
      </div>
      {order.payments.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Thanh toán</p>
          {order.payments.map((p) => (
            <p key={p.id} className="flex justify-between text-sm">
              <span>
                {p.methodName} · {formatDateTime(p.paidAt)}
                {p.refundedAmount > 0 && <span className="text-brick"> (hoàn {formatVnd(p.refundedAmount)})</span>}
              </span>
              <span className="tabular">{formatVnd(p.amount)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const { branch } = useSession();
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <>
      <PageHeader eyebrow="Vận hành" title="Đơn hàng" description="Lịch sử đơn của chi nhánh. Tìm theo mã đơn, bấm một dòng để xem chi tiết." />
      <ResourceList<OrderSummaryDto>
        path="/orders"
        query={{ branchId: branch?.id, status, date }}
        columns={COLUMNS}
        rowKey={(o) => o.id}
        onRowClick={(o) => setOpenId(o.id)}
        emptyTitle="Không có đơn nào"
        toolbar={
          <>
            <Select
              value={status}
              onChange={setStatus}
              className="w-44"
              aria-label="Trạng thái"
              options={[{ value: "", label: "Mọi trạng thái" }, ...Object.entries(ORDER_STATUS).map(([k, v]) => ({ value: k, label: v.text }))]}
            />
            <DateInput value={date} onChange={setDate} className="w-40" aria-label="Ngày" />
          </>
        }
      />
      <Modal open={openId !== null} wide title="Chi tiết đơn" onClose={() => setOpenId(null)}>
        {openId && <OrderDetail id={openId} />}
      </Modal>
    </>
  );
}
