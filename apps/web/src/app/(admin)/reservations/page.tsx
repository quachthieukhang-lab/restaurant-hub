"use client";

import type { CustomerDto, ReservationDto, ReservationStatus, TableDto } from "@restaurant-hub/shared";
import { CalendarPlus, Phone } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSession } from "@/components/shell/session-context";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { DateInput, Field, NumberInput, Select, Textarea, TimeInput } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend, qs } from "@/lib/api-client";
import { formatTime, formatVnd, localDateString } from "@/lib/format";
import { labelOf, RESERVATION_STATUS } from "@/lib/labels";

/** Thao tác hợp lệ theo trạng thái (khớp RESERVATION_TRANSITIONS phía API). */
const ACTIONS: Partial<Record<ReservationStatus, { to: ReservationStatus; label: string; danger?: boolean }[]>> = {
  PENDING: [
    { to: "CONFIRMED", label: "Xác nhận" },
    { to: "CANCELLED", label: "Hủy", danger: true },
  ],
  CONFIRMED: [
    { to: "SEATED", label: "Nhận bàn" },
    { to: "NO_SHOW", label: "Không đến", danger: true },
    { to: "CANCELLED", label: "Hủy", danger: true },
  ],
  SEATED: [{ to: "COMPLETED", label: "Hoàn tất" }],
};

interface FormState {
  customerId: string;
  time: string;
  guestCount: string;
  tableIds: number[];
  deposit: string;
  request: string;
}

const EMPTY_FORM: FormState = { customerId: "", time: "19:00", guestCount: "2", tableIds: [], deposit: "0", request: "" };

function ReservationForm({ date, onDone }: { date: string; onDone: () => void }) {
  const { branch } = useSession();
  const customers = useApiList<CustomerDto>("/customers?limit=200");
  const tables = useApiList<TableDto>(`/tables${qs({ branchId: branch?.id, limit: 200 })}`);
  const { run, pending } = useAction();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const toggleTable = (id: number) =>
    set({ tableIds: form.tableIds.includes(id) ? form.tableIds.filter((t) => t !== id) : [...form.tableIds, id] });

  const submit = () =>
    run(async () => {
      await apiSend("POST", "/reservations", {
        branchId: branch?.id,
        customerId: Number(form.customerId),
        arrivalTime: new Date(`${date}T${form.time}:00`).toISOString(),
        guestCount: Number(form.guestCount),
        depositAmount: Number(form.deposit) || 0,
        specialRequest: form.request.trim() || null,
        tableIds: form.tableIds,
      });
      onDone();
    }, "Đã tạo đặt bàn");

  return (
    <div className="space-y-4">
      <Field label="Khách hàng">
        <Select
          searchable
          value={form.customerId}
          onChange={(v) => set({ customerId: v })}
          options={[
            { value: "", label: "Chọn khách…" },
            ...customers.items.map((c) => ({ value: String(c.id), label: `${c.fullName} · ${c.phone}` })),
          ]}
        />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Giờ đến">
          <TimeInput value={form.time} onChange={(v) => set({ time: v })} />
        </Field>
        <Field label="Số khách">
          <NumberInput min={1} value={form.guestCount} onChange={(v) => set({ guestCount: v })} />
        </Field>
        <Field label="Đặt cọc">
          <NumberInput money min={0} step={10000} value={form.deposit} onChange={(v) => set({ deposit: v })} />
        </Field>
      </div>
      <Field label="Bàn giữ chỗ" hint="Có thể bỏ trống và xếp bàn khi khách đến.">
        <div className="flex flex-wrap gap-1.5">
          {tables.items.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={form.tableIds.includes(t.id)}
              onClick={() => toggleTable(t.id)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs transition-colors",
                form.tableIds.includes(t.id) ? "border-cocoa bg-cocoa text-cream" : "border-line bg-white hover:border-caramel",
              )}
            >
              {t.tableNumber} · {t.capacity}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Yêu cầu đặc biệt">
        <Textarea value={form.request} onChange={(e) => set({ request: e.target.value })} maxLength={500} />
      </Field>
      <Button className="w-full" loading={pending} disabled={!form.customerId || !form.time} onClick={submit}>
        Tạo đặt bàn
      </Button>
    </div>
  );
}

function ReservationCard({ r, onStatus }: { r: ReservationDto; onStatus: (to: ReservationStatus) => void }) {
  return (
    <Card className="flex flex-wrap items-center gap-5 p-5">
      <div className="w-20 text-center">
        <p className="font-display text-3xl font-semibold text-cocoa tabular">{formatTime(r.arrivalTime)}</p>
        <p className="text-xs text-muted">{r.guestCount} khách</p>
      </div>
      <div className="min-w-48 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-lg font-semibold">{r.customerName}</p>
          <StatusBadge label={labelOf(RESERVATION_STATUS, r.status)} />
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Phone className="size-3.5" /> {r.customerPhone}
          </span>
          {r.tables.length > 0 && <span>· Bàn {r.tables.map((t) => t.tableNumber).join(", ")}</span>}
          {r.depositAmount > 0 && <span>· Cọc {formatVnd(r.depositAmount)}</span>}
        </p>
        {r.specialRequest && <p className="mt-1 text-sm italic text-caramel-ink">“{r.specialRequest}”</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {(ACTIONS[r.status] ?? []).map((a) => (
          <Button key={a.to} size="sm" variant={a.danger ? "ghost" : "secondary"} onClick={() => onStatus(a.to)}>
            {a.label}
          </Button>
        ))}
      </div>
    </Card>
  );
}

export default function ReservationsPage() {
  const { branch, employee } = useSession();
  const [date, setDate] = useState(() => localDateString());
  const [creating, setCreating] = useState(false);
  const list = useApiList<ReservationDto>(`/reservations${qs({ branchId: branch?.id, date, limit: 200 })}`);
  const { run } = useAction();

  const changeStatus = (r: ReservationDto, to: ReservationStatus) =>
    run(async () => {
      await apiSend("PATCH", `/reservations/${r.id}/status`, { status: to, employeeId: employee?.id });
      list.reload();
    }, `${r.customerName}: ${labelOf(RESERVATION_STATUS, to).text}`);

  let body: ReactNode;
  if (list.error && !list.data) body = <ErrorState message={list.error} onRetry={list.reload} />;
  else if (list.loading) body = <Loading />;
  else if (!list.items.length) body = <EmptyState title="Không có lượt đặt bàn" description="Chọn ngày khác hoặc tạo đặt bàn mới." />;
  else
    body = (
      <div className="space-y-3">
        {list.items.map((r) => (
          <ReservationCard key={r.id} r={r} onStatus={(to) => changeStatus(r, to)} />
        ))}
      </div>
    );

  return (
    <>
      <PageHeader
        eyebrow="Vận hành"
        title="Đặt bàn"
        description="Mỗi lượt giữ bàn trong 2 giờ; hệ thống chặn đặt trùng bàn trong khung giờ đó."
        actions={
          <>
            <DateInput value={date} onChange={setDate} className="w-40" aria-label="Ngày" />
            <Button onClick={() => setCreating(true)}>
              <CalendarPlus className="size-4" /> Đặt bàn mới
            </Button>
          </>
        }
      />
      {body}
      <Modal open={creating} title={`Đặt bàn ngày ${new Date(`${date}T00:00:00`).toLocaleDateString("vi-VN")}`} onClose={() => setCreating(false)}>
        <ReservationForm
          date={date}
          onDone={() => {
            setCreating(false);
            list.reload();
          }}
        />
      </Modal>
    </>
  );
}
