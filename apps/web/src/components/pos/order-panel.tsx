"use client";

import type { OrderDetailDto, OrderItemDto } from "@restaurant-hub/shared";
import { Minus, Plus, Send, Trash2, Wallet } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, NumberInput } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { formatVnd } from "@/lib/format";
import { KITCHEN_STATUS, labelOf, ORDER_STATUS } from "@/lib/labels";
import type { CartLine } from "./cart";

interface Props {
  title: string;
  order: OrderDetailDto | null;
  cart: CartLine[];
  guestCount: number;
  busy: boolean;
  onGuestCount: (n: number) => void;
  onQuantity: (key: string, delta: number) => void;
  onSend: () => void;
  onPay: () => void;
  onVoid: (item: OrderItemDto, reason: string) => void;
}

function OrderedLine({ item, onVoid }: { item: OrderItemDto; onVoid: () => void }) {
  const isVoid = item.kitchenStatus === "VOID";
  return (
    <li className={isVoid ? "opacity-50" : undefined}>
      <div className="flex items-start gap-2">
        <span className="w-6 shrink-0 text-sm font-semibold text-cocoa tabular">{item.quantity}×</span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm ${isVoid ? "line-through" : ""}`}>{item.itemName}</p>
          {item.modifiers.length > 0 && <p className="text-xs text-muted">{item.modifiers.map((m) => m.name).join(", ")}</p>}
          {item.note && <p className="text-xs italic text-caramel-ink">“{item.note}”</p>}
          <div className="mt-1">
            <StatusBadge label={labelOf(KITCHEN_STATUS, item.kitchenStatus)} />
          </div>
        </div>
        <span className="text-sm tabular">{formatVnd(item.lineTotal)}</span>
        {!isVoid && (
          <button type="button" onClick={onVoid} className="rounded-full p-1 text-muted hover:bg-brick-soft hover:text-brick" aria-label={`Hủy ${item.itemName}`}>
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </li>
  );
}

function CartRow({ line, onQuantity }: { line: CartLine; onQuantity: (delta: number) => void }) {
  return (
    <li className="flex items-start gap-2">
      <div className="flex items-center gap-1 rounded-full bg-sand p-0.5">
        <button type="button" onClick={() => onQuantity(-1)} className="rounded-full p-1 hover:bg-white" aria-label="Bớt">
          <Minus className="size-3" />
        </button>
        <span className="w-5 text-center text-sm font-semibold tabular">{line.quantity}</span>
        <button type="button" onClick={() => onQuantity(1)} className="rounded-full p-1 hover:bg-white" aria-label="Thêm">
          <Plus className="size-3" />
        </button>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm">{line.item.name}</p>
        {line.optionNames.length > 0 && <p className="text-xs text-muted">{line.optionNames.join(", ")}</p>}
        {line.note && <p className="text-xs italic text-caramel-ink">“{line.note}”</p>}
      </div>
      <span className="text-sm tabular">{formatVnd(line.unitPrice * line.quantity)}</span>
    </li>
  );
}

export function OrderPanel({ title, order, cart, guestCount, busy, onGuestCount, onQuantity, onSend, onPay, onVoid }: Props) {
  const [voiding, setVoiding] = useState<OrderItemDto | null>(null);
  const [reason, setReason] = useState("");
  const cartTotal = cart.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const hasUnsent = cart.length > 0 || Boolean(order?.items.some((i) => i.kitchenStatus === "PENDING"));
  const canPay = Boolean(order && order.status !== "PAID" && order.status !== "CANCELLED" && order.balanceDue > 0 && cart.length === 0);

  return (
    // Cao theo nội dung, tối đa vừa màn hình kể cả khi chưa cuộn (header trang chiếm ~12rem).
    <Card className="flex flex-col xl:max-h-[calc(100vh-12rem)]">
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">{title}</h2>
          {order && <StatusBadge label={labelOf(ORDER_STATUS, order.status)} />}
        </div>
        {order ? (
          <p className="mt-1 text-xs text-muted">
            {order.code} · {order.guestCount} khách · {order.employeeName}
          </p>
        ) : (
          <label className="mt-2 flex items-center gap-2 whitespace-nowrap text-xs text-muted">
            Số khách
            <NumberInput min={1} max={200} value={String(guestCount)} onChange={(v) => onGuestCount(Math.max(1, Number(v) || 1))} className="w-20" />
          </label>
        )}
      </div>

      <div className="min-h-40 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {order && order.items.length > 0 && (
          <section>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Đã gọi</p>
            <ul className="space-y-3">
              {order.items.map((item) => (
                <OrderedLine key={item.id} item={item} onVoid={() => setVoiding(item)} />
              ))}
            </ul>
          </section>
        )}
        {cart.length > 0 && (
          <section>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-caramel-ink">Món mới · chưa gửi bếp</p>
            <ul className="space-y-3">
              {cart.map((line) => (
                <CartRow key={line.key} line={line} onQuantity={(d) => onQuantity(line.key, d)} />
              ))}
            </ul>
          </section>
        )}
        {!order?.items.length && !cart.length && <p className="py-10 text-center text-sm text-muted">Chọn món từ thực đơn để bắt đầu.</p>}
      </div>

      <div className="space-y-3 border-t border-line bg-sand/40 px-5 py-4">
        {order && (
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-muted">
              <span>Tạm tính</span>
              <span className="tabular">{formatVnd(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Phí DV + VAT{order.discountAmount > 0 ? " − KM" : ""}</span>
              <span className="tabular">{formatVnd(order.totalAmount - order.subtotal)}</span>
            </div>
            <div className="flex justify-between font-display text-lg font-semibold">
              <span>{order.paidAmount > 0 ? "Còn lại" : "Tổng"}</span>
              <span className="tabular">{formatVnd(order.balanceDue)}</span>
            </div>
          </div>
        )}
        {cart.length > 0 && (
          <p className="flex justify-between text-sm">
            <span className="text-muted">Món mới (chưa tính phí)</span>
            <span className="font-medium tabular">+{formatVnd(cartTotal)}</span>
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={!hasUnsent} loading={busy} onClick={onSend}>
            <Send className="size-4" /> Gửi bếp
          </Button>
          <Button disabled={!canPay} onClick={onPay}>
            <Wallet className="size-4" /> Thanh toán
          </Button>
        </div>
      </div>

      <Modal
        open={voiding !== null}
        title={`Hủy món: ${voiding?.itemName ?? ""}`}
        onClose={() => setVoiding(null)}
        footer={
          <Button
            variant="danger"
            disabled={!reason.trim()}
            onClick={() => {
              if (voiding) onVoid(voiding, reason.trim());
              setVoiding(null);
              setReason("");
            }}
          >
            Xác nhận hủy
          </Button>
        }
      >
        <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do hủy (bắt buộc)" maxLength={255} />
      </Modal>
    </Card>
  );
}
