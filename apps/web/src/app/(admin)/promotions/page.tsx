"use client";

import type { DiscountType, PromotionDto } from "@restaurant-hub/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { DateInput, Field, Input, NumberInput, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import type { Column } from "@/components/ui/table";
import { useAction } from "@/hooks/use-action";
import { useNow } from "@/hooks/use-now";
import { apiSend } from "@/lib/api-client";
import { formatDate, formatVnd, localDateString } from "@/lib/format";

function describe(p: PromotionDto): string {
  const value = p.discountType === "PERCENT" ? `${p.discountValue}%` : formatVnd(p.discountValue);
  const cap = p.maxDiscount ? `, tối đa ${formatVnd(p.maxDiscount)}` : "";
  const min = p.minOrderAmount ? ` cho đơn từ ${formatVnd(p.minOrderAmount)}` : "";
  return `Giảm ${value}${cap}${min}`;
}

function promoState(p: PromotionDto, now: number): { text: string; tone: "olive" | "amber" | "neutral" | "brick" } {
  if (!p.isActive) return { text: "Tắt", tone: "neutral" };
  if (!now) return { text: "Bật", tone: "neutral" };
  if (now < new Date(p.startAt).getTime()) return { text: "Sắp chạy", tone: "amber" };
  if (now > new Date(p.endAt).getTime()) return { text: "Hết hạn", tone: "neutral" };
  if (p.usageLimit !== null && p.usedCount >= p.usageLimit) return { text: "Hết lượt", tone: "brick" };
  return { text: "Đang chạy", tone: "olive" };
}

interface FormState {
  code: string;
  name: string;
  discountType: DiscountType;
  discountValue: string;
  minOrderAmount: string;
  maxDiscount: string;
  usageLimit: string;
  startDate: string;
  endDate: string;
}

function PromotionForm({ onDone }: { onDone: () => void }) {
  const { run, pending } = useAction();
  const [f, setF] = useState<FormState>(() => {
    const today = localDateString();
    return {
      code: "",
      name: "",
      discountType: "PERCENT",
      discountValue: "10",
      minOrderAmount: "0",
      maxDiscount: "",
      usageLimit: "",
      startDate: today,
      endDate: today,
    };
  });
  const set = (patch: Partial<FormState>) => setF((prev) => ({ ...prev, ...patch }));

  const submit = () =>
    run(async () => {
      await apiSend("POST", "/promotions", {
        code: f.code,
        name: f.name,
        discountType: f.discountType,
        discountValue: Number(f.discountValue),
        minOrderAmount: Number(f.minOrderAmount) || 0,
        maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : null,
        usageLimit: f.usageLimit ? Number(f.usageLimit) : null,
        startAt: new Date(`${f.startDate}T00:00:00`).toISOString(),
        endAt: new Date(`${f.endDate}T23:59:59`).toISOString(),
      });
      onDone();
    }, "Đã tạo khuyến mãi");

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Mã">
        <Input value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="GIAM20" maxLength={30} />
      </Field>
      <Field label="Tên chương trình">
        <Input value={f.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} />
      </Field>
      <Field label="Kiểu giảm">
        <Select
          value={f.discountType}
          onChange={(v) => set({ discountType: v as DiscountType })}
          options={[
            { value: "PERCENT", label: "Phần trăm (%)" },
            { value: "FIXED", label: "Số tiền cố định" },
          ]}
        />
      </Field>
      <Field label={f.discountType === "PERCENT" ? "Giá trị (%)" : "Giá trị (₫)"}>
        <NumberInput min={1} value={f.discountValue} onChange={(v) => set({ discountValue: v })} />
      </Field>
      <Field label="Đơn tối thiểu (₫)">
        <NumberInput money min={0} step={10000} value={f.minOrderAmount} onChange={(v) => set({ minOrderAmount: v })} />
      </Field>
      <Field label="Giảm tối đa (₫)" hint="Bỏ trống nếu không giới hạn">
        <NumberInput money min={0} step={10000} value={f.maxDiscount} onChange={(v) => set({ maxDiscount: v })} />
      </Field>
      <Field label="Từ ngày">
        <DateInput value={f.startDate} onChange={(v) => set({ startDate: v })} />
      </Field>
      <Field label="Đến ngày">
        <DateInput value={f.endDate} onChange={(v) => set({ endDate: v })} />
      </Field>
      <Field label="Số lượt tối đa" hint="Bỏ trống nếu không giới hạn">
        <NumberInput min={1} value={f.usageLimit} onChange={(v) => set({ usageLimit: v })} />
      </Field>
      <div className="flex items-end">
        <Button
          className="w-full"
          loading={pending}
          disabled={f.code.length < 3 || !f.name.trim() || !Number(f.discountValue)}
          onClick={submit}
        >
          Tạo khuyến mãi
        </Button>
      </div>
    </div>
  );
}

export default function PromotionsPage() {
  const { run } = useAction();
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const now = useNow(60_000);

  const toggle = (p: PromotionDto) =>
    run(async () => {
      await apiSend("PATCH", `/promotions/${p.id}`, { isActive: !p.isActive });
      setVersion((v) => v + 1);
    }, `${p.code}: ${p.isActive ? "đã tắt" : "đã bật"}`);

  const columns: Column<PromotionDto>[] = [
    {
      key: "code",
      header: "Mã",
      render: (p) => <span className="rounded-lg bg-sand px-2 py-1 font-mono text-sm font-semibold text-cocoa">{p.code}</span>,
    },
    {
      key: "name",
      header: "Chương trình",
      render: (p) => (
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-muted">{describe(p)}</p>
        </div>
      ),
    },
    { key: "period", header: "Thời gian", render: (p) => `${formatDate(p.startAt)} – ${formatDate(p.endAt)}` },
    { key: "usage", header: "Đã dùng", align: "right", render: (p) => `${p.usedCount}${p.usageLimit ? ` / ${p.usageLimit}` : ""}` },
    {
      key: "state",
      header: "Trạng thái",
      render: (p) => {
        const s = promoState(p, now);
        return <Badge tone={s.tone}>{s.text}</Badge>;
      },
    },
    {
      key: "toggle",
      header: "",
      align: "right",
      render: (p) => (
        <Button size="sm" variant="ghost" onClick={() => toggle(p)}>
          {p.isActive ? "Tắt" : "Bật"}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Quản lý"
        title="Khuyến mãi"
        description="Nhân viên nhập mã ở bước thanh toán; hệ thống tự kiểm tra hạn, lượt dùng và giá trị đơn tối thiểu."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Tạo khuyến mãi
          </Button>
        }
      />
      <ResourceList<PromotionDto> path="/promotions" columns={columns} rowKey={(p) => p.id} version={version} emptyTitle="Chưa có khuyến mãi" />
      <Modal open={creating} wide title="Khuyến mãi mới" onClose={() => setCreating(false)}>
        <PromotionForm
          onDone={() => {
            setCreating(false);
            setVersion((v) => v + 1);
          }}
        />
      </Modal>
    </>
  );
}
