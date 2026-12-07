"use client";

import type { OrderDetailDto, PaymentMethodDto } from "@restaurant-hub/shared";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Field, Input, NumberInput } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend } from "@/lib/api-client";
import { formatVnd } from "@/lib/format";

interface Props {
  order: OrderDetailDto;
  employeeId: number;
  onClose: () => void;
  onChanged: () => void;
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between", strong ? "pt-2 font-display text-xl font-semibold" : "text-sm text-muted")}>
      <span>{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}

export function PaymentModal({ order, employeeId, onClose, onChanged }: Props) {
  const methods = useApiList<PaymentMethodDto>("/payment-methods?limit=50");
  const { run, pending } = useAction();
  const [methodId, setMethodId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [promo, setPromo] = useState("");
  const [taxCode, setTaxCode] = useState("");
  const [company, setCompany] = useState("");

  const active = methods.items.filter((m) => m.isActive);
  const chosenMethod = methodId ?? active[0]?.id ?? null;
  const payAmount = amount === "" ? order.balanceDue : Number(amount);
  const paid = order.status === "PAID";

  const applyPromo = () =>
    run(async () => {
      await apiSend("POST", `/orders/${order.id}/promotions`, { code: promo.trim(), employeeId });
      setPromo("");
      onChanged();
    }, "Đã áp dụng khuyến mãi");

  const pay = () =>
    run(async () => {
      await apiSend("POST", `/orders/${order.id}/payments`, { methodId: chosenMethod, employeeId, amount: payAmount });
      setAmount("");
      onChanged();
    }, "Đã ghi nhận thanh toán");

  const issueInvoice = () =>
    run(async () => {
      await apiSend("POST", `/orders/${order.id}/invoice`, { taxCode: taxCode.trim() || null, companyName: company.trim() || null });
      onChanged();
    }, "Đã xuất hóa đơn");

  return (
    <Modal open title={`Thanh toán · ${order.tableNumber ? `Bàn ${order.tableNumber}` : "Mang đi"}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="space-y-1.5 rounded-2xl bg-white p-4 ring-1 ring-line">
          <Row label="Tạm tính" value={formatVnd(order.subtotal)} />
          {order.discountAmount > 0 && <Row label="Giảm giá" value={`− ${formatVnd(order.discountAmount)}`} />}
          {order.serviceCharge > 0 && <Row label="Phí phục vụ" value={formatVnd(order.serviceCharge)} />}
          <Row label="VAT" value={formatVnd(order.taxAmount)} />
          <Row strong label="Tổng cộng" value={formatVnd(order.totalAmount)} />
          {order.paidAmount > 0 && <Row label="Đã thu" value={formatVnd(order.paidAmount)} />}
          {!paid && order.paidAmount > 0 && <Row label="Còn lại" value={formatVnd(order.balanceDue)} />}
        </div>

        {paid ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 rounded-2xl bg-olive-soft px-4 py-3 text-sm text-olive">
              <CheckCircle2 className="size-5" /> Đơn đã thanh toán đủ. Bàn chuyển sang trạng thái dọn.
            </p>
            {order.invoiceId ? (
              <p className="text-sm text-muted">Đã xuất hóa đơn VAT cho đơn này.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Mã số thuế">
                  <Input value={taxCode} onChange={(e) => setTaxCode(e.target.value)} maxLength={20} />
                </Field>
                <Field label="Tên công ty">
                  <Input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={200} />
                </Field>
                <Button variant="secondary" className="sm:col-span-2" loading={pending} onClick={issueInvoice}>
                  Xuất hóa đơn VAT
                </Button>
              </div>
            )}
            <Button className="w-full" onClick={onClose}>
              Xong
            </Button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <Input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Mã khuyến mãi" className="uppercase" />
              <Button variant="secondary" disabled={!promo.trim()} loading={pending} onClick={applyPromo}>
                Áp dụng
              </Button>
            </div>
            {order.promotions.map((p) => (
              <p key={p.promotionId} className="-mt-3 text-xs text-olive">
                {p.code}: −{formatVnd(p.discountApplied)}
              </p>
            ))}

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Phương thức</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {active.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={chosenMethod === m.id}
                    onClick={() => setMethodId(m.id)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-sm transition-colors",
                      chosenMethod === m.id ? "border-cocoa bg-cocoa text-cream" : "border-line bg-white hover:border-caramel",
                    )}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Số tiền thu" hint="Nhập ít hơn để thanh toán nhiều lần (tách hóa đơn).">
              <NumberInput money
                min={1}
                max={order.balanceDue}
                value={amount}
                placeholder={String(order.balanceDue)}
                onChange={setAmount}
                className="tabular"
              />
            </Field>

            <Button
              size="lg"
              className="w-full"
              loading={pending}
              disabled={!chosenMethod || !(payAmount > 0) || payAmount > order.balanceDue}
              onClick={pay}
            >
              Thu {formatVnd(payAmount || 0)}
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
