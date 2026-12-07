"use client";

import type { CustomerDto, LoyaltyTransactionDto } from "@restaurant-hub/shared";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { DateInput, Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Loading } from "@/components/ui/states";
import type { Column } from "@/components/ui/table";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend } from "@/lib/api-client";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { labelOf, MEMBERSHIP_TIER } from "@/lib/labels";

const COLUMNS: Column<CustomerDto>[] = [
  {
    key: "name",
    header: "Khách hàng",
    render: (c) => (
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-sand font-display text-cocoa">
          {c.fullName.split(" ").at(-1)?.[0]}
        </span>
        <div>
          <p className="font-medium">{c.fullName}</p>
          <p className="text-xs text-muted">{c.email ?? "—"}</p>
        </div>
      </div>
    ),
  },
  { key: "phone", header: "Điện thoại", render: (c) => c.phone },
  { key: "tier", header: "Hạng", render: (c) => <StatusBadge label={labelOf(MEMBERSHIP_TIER, c.membershipTier)} /> },
  { key: "points", header: "Điểm", align: "right", render: (c) => formatNumber(c.loyaltyPoints) },
  { key: "since", header: "Tham gia", render: (c) => formatDate(c.createdAt) },
];

const TX_LABEL: Record<string, string> = { EARN: "Tích điểm", REDEEM: "Đổi điểm", ADJUST: "Điều chỉnh" };

function LoyaltyHistory({ customer }: { customer: CustomerDto }) {
  const history = useApiList<LoyaltyTransactionDto>(`/customers/${customer.id}/loyalty`);
  if (history.loading) return <Loading />;
  if (!history.items.length) return <EmptyState title="Chưa có giao dịch điểm" />;
  return (
    <ul className="divide-y divide-line">
      {history.items.map((t) => (
        <li key={t.id} className="flex items-center justify-between py-3 text-sm">
          <span>
            {TX_LABEL[t.txType] ?? t.txType}
            {t.orderId && <span className="text-muted"> · đơn #{t.orderId}</span>}
            <span className="block text-xs text-muted">{formatDateTime(t.createdAt)}</span>
          </span>
          <span className={t.points >= 0 ? "font-semibold text-olive tabular" : "font-semibold text-brick tabular"}>
            {t.points >= 0 ? "+" : ""}
            {t.points}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CustomerForm({ onDone }: { onDone: () => void }) {
  const { run, pending } = useAction();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [birthday, setBirthday] = useState("");

  const submit = () =>
    run(async () => {
      await apiSend("POST", "/customers", {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        birthday: birthday || null,
      });
      onDone();
    }, "Đã thêm khách hàng");

  return (
    <div className="space-y-4">
      <Field label="Họ tên">
        <Input value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={120} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Điện thoại">
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" />
        </Field>
        <Field label="Ngày sinh">
          <DateInput value={birthday} onChange={setBirthday} />
        </Field>
      </div>
      <Field label="Email">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Button className="w-full" loading={pending} disabled={!fullName.trim() || !phone.trim()} onClick={submit}>
        Thêm khách hàng
      </Button>
    </div>
  );
}

export default function CustomersPage() {
  const [selected, setSelected] = useState<CustomerDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const historyTitle = selected ? `${selected.fullName} · ${formatNumber(selected.loyaltyPoints)} điểm` : "";

  return (
    <>
      <PageHeader
        eyebrow="Quản lý"
        title="Khách hàng"
        description="Khách tích 1 điểm cho mỗi 10.000₫ khi đơn được thanh toán đủ. Tìm theo tên hoặc số điện thoại."
        actions={
          <Button onClick={() => setCreating(true)}>
            <UserPlus className="size-4" /> Thêm khách
          </Button>
        }
      />
      <ResourceList<CustomerDto>
        path="/customers"
        columns={COLUMNS}
        rowKey={(c) => c.id}
        onRowClick={setSelected}
        version={version}
        emptyTitle="Chưa có khách hàng"
      />
      <Modal open={selected !== null} title={historyTitle} onClose={() => setSelected(null)}>
        {selected && <LoyaltyHistory customer={selected} />}
      </Modal>
      <Modal open={creating} title="Khách hàng mới" onClose={() => setCreating(false)}>
        <CustomerForm
          onDone={() => {
            setCreating(false);
            setVersion((v) => v + 1);
          }}
        />
      </Modal>
    </>
  );
}
