"use client";

import type { TableDto, TableStatus } from "@restaurant-hub/shared";
import { Users } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { useSession } from "@/components/shell/session-context";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend, qs } from "@/lib/api-client";
import { labelOf, TABLE_STATUS } from "@/lib/labels";

const REFRESH_MS = 15_000;

const TILE: Record<string, string> = {
  AVAILABLE: "bg-white border-line",
  OCCUPIED: "bg-roast border-roast text-cream",
  RESERVED: "bg-teal-soft border-teal/30",
  CLEANING: "bg-amber-soft border-amber/30",
};

/** Trạng thái có thể đặt tay (OCCUPIED do order quản lý). */
const MANUAL_STATUSES: TableStatus[] = ["AVAILABLE", "RESERVED", "CLEANING"];

function TableTile({ table, onClick }: { table: TableDto; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex aspect-square flex-col items-center justify-center rounded-3xl border-2 transition-transform hover:-translate-y-1 hover:shadow-lg",
        TILE[table.status] ?? TILE.AVAILABLE,
      )}
    >
      <span className="font-display text-3xl font-semibold">{table.tableNumber}</span>
      <span className="mt-1 flex items-center gap-1 text-xs opacity-75">
        <Users className="size-3.5" /> {table.capacity}
      </span>
      <span className="mt-2 text-[11px] font-medium uppercase tracking-wider opacity-80">{labelOf(TABLE_STATUS, table.status).text}</span>
    </button>
  );
}

export default function TablesPage() {
  const { branch } = useSession();
  const tables = useApiList<TableDto>(`/tables${qs({ branchId: branch?.id, limit: 200 })}`, REFRESH_MS);
  const { run, pending } = useAction();
  const [selected, setSelected] = useState<TableDto | null>(null);

  const setStatus = (table: TableDto, status: TableStatus) =>
    run(async () => {
      await apiSend("PATCH", `/tables/${table.id}/status`, { status });
      setSelected(null);
      tables.reload();
    }, `Bàn ${table.tableNumber}: ${labelOf(TABLE_STATUS, status).text}`);

  const areas = [...new Set(tables.items.map((t) => t.areaName))];
  const count = (status: string) => tables.items.filter((t) => t.status === status).length;

  let body: ReactNode;
  if (tables.error && !tables.data) body = <ErrorState message={tables.error} onRetry={tables.reload} />;
  else if (tables.loading) body = <Loading />;
  else if (!tables.items.length) body = <EmptyState title="Chi nhánh chưa có bàn" />;
  else
    body = (
      <div className="space-y-8">
        {areas.map((area) => (
          <section key={area}>
            <h2 className="mb-4 text-xl font-semibold">{area}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {tables.items
                .filter((t) => t.areaName === area)
                .map((t) => (
                  <TableTile key={t.id} table={t} onClick={() => setSelected(t)} />
                ))}
            </div>
          </section>
        ))}
      </div>
    );

  return (
    <>
      <PageHeader
        eyebrow="Vận hành"
        title="Sơ đồ bàn"
        description="Trạng thái bàn theo thời gian thực. Bấm vào bàn để đổi trạng thái hoặc mở đơn."
        actions={Object.keys(TABLE_STATUS).map((s) => (
          <span key={s} className="flex items-center gap-1.5 text-sm text-muted">
            <StatusBadge label={labelOf(TABLE_STATUS, s)} />
            <span className="tabular">{count(s)}</span>
          </span>
        ))}
      />
      {body}

      <Modal open={selected !== null} title={`Bàn ${selected?.tableNumber ?? ""}`} onClose={() => setSelected(null)}>
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              {selected.areaName} · {selected.capacity} chỗ · hiện{" "}
              <strong className="text-espresso">{labelOf(TABLE_STATUS, selected.status).text.toLowerCase()}</strong>
            </p>
            {selected.openOrderId ? (
              <Link
                href="/pos"
                className="flex h-10 w-full items-center justify-center rounded-full bg-cocoa text-sm font-medium text-cream hover:bg-cocoa-dark"
              >
                Mở bán hàng để gọi thêm / thanh toán
              </Link>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {MANUAL_STATUSES.map((s) => (
                  <Button
                    key={s}
                    variant={s === selected.status ? "primary" : "secondary"}
                    loading={pending}
                    disabled={s === selected.status}
                    onClick={() => setStatus(selected, s)}
                  >
                    {labelOf(TABLE_STATUS, s).text}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
