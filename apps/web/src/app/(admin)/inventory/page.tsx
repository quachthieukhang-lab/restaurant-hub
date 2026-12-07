"use client";

import { Checkbox } from "antd";
import type { InventoryDto, PurchaseOrderDto, SupplierDto } from "@restaurant-hub/shared";
import { AlertTriangle } from "lucide-react";
import { type ReactNode, useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { useSession } from "@/components/shell/session-context";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Field, Input, NumberInput, SearchInput, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { type Column, DataTable } from "@/components/ui/table";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend, qs } from "@/lib/api-client";
import { formatDate, formatNumber, formatVnd } from "@/lib/format";
import { labelOf, PURCHASE_STATUS } from "@/lib/labels";

type Tab = "stock" | "purchases" | "suppliers";
const TABS: { id: Tab; label: string }[] = [
  { id: "stock", label: "Tồn kho" },
  { id: "purchases", label: "Phiếu nhập" },
  { id: "suppliers", label: "Nhà cung cấp" },
];

type AdjustType = "ADJUSTMENT" | "WASTE";

function AdjustModal({ row, onClose, onDone }: { row: InventoryDto; onClose: () => void; onDone: () => void }) {
  const { branch, employee } = useSession();
  const { run, pending } = useAction();
  const [type, setType] = useState<AdjustType>("ADJUSTMENT");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const value = Number(quantity);

  const submit = () =>
    run(async () => {
      await apiSend("POST", "/inventory/adjustments", {
        branchId: branch?.id,
        ingredientId: row.ingredientId,
        employeeId: employee?.id,
        movementType: type,
        quantity: value,
        note: note.trim() || undefined,
      });
      onDone();
    }, `Đã cập nhật ${row.ingredientName}`);

  return (
    <Modal open title={`Điều chỉnh: ${row.ingredientName}`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-muted">
          Tồn hiện tại:{" "}
          <strong className="text-espresso">
            {formatNumber(row.quantityOnHand)} {row.unit}
          </strong>
        </p>
        <Field label="Loại">
          <Select
            value={type}
            onChange={(v) => setType(v as AdjustType)}
            options={[
              { value: "ADJUSTMENT", label: "Kiểm kê / điều chỉnh (+ nhập, − xuất)" },
              { value: "WASTE", label: "Hủy hao hụt (luôn trừ kho)" },
            ]}
          />
        </Field>
        <Field label={`Số lượng (${row.unit})`}>
          <NumberInput step={0.001} value={quantity} onChange={setQuantity} />
        </Field>
        <Field label="Ghi chú">
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={255} />
        </Field>
        <Button className="w-full" loading={pending} disabled={!value} onClick={submit}>
          Lưu điều chỉnh
        </Button>
      </div>
    </Modal>
  );
}

const STOCK_COLUMNS: Column<InventoryDto>[] = [
  {
    key: "name",
    header: "Nguyên liệu",
    render: (r) => (
      <div>
        <p className="font-medium">{r.ingredientName}</p>
        <p className="text-xs text-muted">{r.ingredientCode}</p>
      </div>
    ),
  },
  {
    key: "qty",
    header: "Tồn",
    align: "right",
    render: (r) => (
      <span className={cn("font-medium", r.isLow && "text-brick")}>
        {formatNumber(r.quantityOnHand)} {r.unit}
      </span>
    ),
  },
  { key: "min", header: "Tối thiểu", align: "right", render: (r) => `${formatNumber(r.minStock)} ${r.unit}` },
  { key: "reorder", header: "Đặt lại", align: "right", render: (r) => `${formatNumber(r.reorderQuantity)} ${r.unit}` },
  {
    key: "state",
    header: "Tình trạng",
    render: (r) =>
      r.isLow ? (
        <Badge tone="brick">
          <AlertTriangle className="size-3" /> Sắp hết
        </Badge>
      ) : (
        <Badge tone="olive">Đủ</Badge>
      ),
  },
];

function StockTab() {
  const { branch } = useSession();
  const [lowOnly, setLowOnly] = useState(false);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<InventoryDto | null>(null);
  const stock = useApiList<InventoryDto>(`/inventory/stock${qs({ branchId: branch?.id, lowOnly: lowOnly || undefined, q: q.trim() })}`);

  let body: ReactNode;
  if (stock.error && !stock.data) {
    body = (
      <div className="p-5">
        <ErrorState message={stock.error} onRetry={stock.reload} />
      </div>
    );
  } else if (stock.loading) {
    body = <Loading />;
  } else if (!stock.items.length) {
    body = (
      <div className="p-5">
        <EmptyState title="Không có nguyên liệu phù hợp" />
      </div>
    );
  } else {
    body = <DataTable columns={STOCK_COLUMNS} rows={stock.items} rowKey={(r) => r.ingredientId} onRowClick={setEditing} />;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} />
        <Checkbox checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="text-sm text-muted">
          Chỉ hàng sắp hết
        </Checkbox>
        <span className="ml-auto text-xs text-muted">Bấm một dòng để điều chỉnh tồn.</span>
      </div>
      {body}
      {editing && (
        <AdjustModal
          row={editing}
          onClose={() => setEditing(null)}
          onDone={() => {
            setEditing(null);
            stock.reload();
          }}
        />
      )}
    </Card>
  );
}

function PurchasesTab() {
  const { branch, employee } = useSession();
  const { run } = useAction();
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  const changeStatus = (po: PurchaseOrderDto, status: "SUBMITTED" | "CANCELLED") =>
    run(async () => {
      await apiSend("PATCH", `/inventory/purchase-orders/${po.id}/status`, { status });
      bump();
    }, `${po.poNumber}: ${labelOf(PURCHASE_STATUS, status).text}`);

  const receiveAll = (po: PurchaseOrderDto) =>
    run(async () => {
      await apiSend("POST", `/inventory/purchase-orders/${po.id}/receive`, {
        employeeId: employee?.id,
        items: po.items.map((i) => ({ ingredientId: i.ingredientId, quantityReceived: i.quantityOrdered })),
      });
      bump();
    }, `Đã nhập kho ${po.poNumber}`);

  const columns: Column<PurchaseOrderDto>[] = [
    { key: "no", header: "Số phiếu", render: (p) => <span className="font-medium">{p.poNumber}</span> },
    { key: "supplier", header: "Nhà cung cấp", render: (p) => p.supplierName },
    { key: "items", header: "Mặt hàng", render: (p) => p.items.map((i) => i.ingredientName).join(", ") },
    { key: "expected", header: "Dự kiến", render: (p) => formatDate(p.expectedDate) },
    { key: "total", header: "Giá trị", align: "right", render: (p) => formatVnd(p.totalAmount) },
    { key: "status", header: "Trạng thái", render: (p) => <StatusBadge label={labelOf(PURCHASE_STATUS, p.status)} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (p) => (
        <div className="flex justify-end gap-1">
          {p.status === "DRAFT" && (
            <Button size="sm" variant="secondary" onClick={() => changeStatus(p, "SUBMITTED")}>
              Gửi NCC
            </Button>
          )}
          {p.status === "SUBMITTED" && (
            <Button size="sm" onClick={() => receiveAll(p)}>
              Nhận đủ hàng
            </Button>
          )}
          {(p.status === "DRAFT" || p.status === "SUBMITTED") && (
            <Button size="sm" variant="ghost" onClick={() => changeStatus(p, "CANCELLED")}>
              Hủy
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <ResourceList<PurchaseOrderDto>
      path="/inventory/purchase-orders"
      query={{ branchId: branch?.id }}
      columns={columns}
      rowKey={(p) => p.id}
      version={version}
      searchable={false}
      emptyTitle="Chưa có phiếu nhập"
    />
  );
}

const SUPPLIER_COLUMNS: Column<SupplierDto>[] = [
  { key: "name", header: "Nhà cung cấp", render: (s) => <span className="font-medium">{s.name}</span> },
  { key: "contact", header: "Liên hệ", render: (s) => [s.contactName, s.phone].filter(Boolean).join(" · ") || "—" },
  { key: "email", header: "Email", render: (s) => s.email ?? "—" },
  { key: "tax", header: "MST", render: (s) => s.taxCode ?? "—" },
  { key: "active", header: "", render: (s) => (s.isActive ? <Badge tone="olive">Hoạt động</Badge> : <Badge>Ngừng</Badge>) },
];

export default function InventoryPage() {
  const [tab, setTab] = useState<Tab>("stock");
  return (
    <>
      <PageHeader
        eyebrow="Quản lý"
        title="Kho & nhập hàng"
        description="Kho tự trừ theo công thức khi món được gửi bếp; nhập kho khi nhận hàng từ phiếu nhập."
        actions={
          <div className="flex rounded-full bg-white p-1 ring-1 ring-line" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm transition-colors",
                  tab === t.id ? "bg-espresso text-cream" : "text-muted hover:text-espresso",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />
      {tab === "stock" && <StockTab />}
      {tab === "purchases" && <PurchasesTab />}
      {tab === "suppliers" && (
        <ResourceList<SupplierDto> path="/inventory/suppliers" columns={SUPPLIER_COLUMNS} rowKey={(s) => s.id} emptyTitle="Chưa có nhà cung cấp" />
      )}
    </>
  );
}
