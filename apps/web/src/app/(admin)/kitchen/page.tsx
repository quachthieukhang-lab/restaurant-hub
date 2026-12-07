"use client";

import type { KitchenStatus, KitchenTicketDto, OrderItemDto } from "@restaurant-hub/shared";
import { Check, Clock } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/components/shell/session-context";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { useNow } from "@/hooks/use-now";
import { apiSend, qs } from "@/lib/api-client";
import { minutesSince } from "@/lib/format";
import { KITCHEN_STATION, KITCHEN_STATUS, labelOf } from "@/lib/labels";

const REFRESH_MS = 10_000;
const WARN_MINUTES = 10;
const LATE_MINUTES = 20;

/** Bước kế tiếp của một món trên màn hình bếp. */
const NEXT_STEP: Partial<Record<KitchenStatus, { to: KitchenStatus; label: string }>> = {
  SENT: { to: "PREPARING", label: "Bắt đầu" },
  PREPARING: { to: "READY", label: "Xong" },
  READY: { to: "SERVED", label: "Đã lên" },
};

function ItemRow({ item, onAdvance }: { item: OrderItemDto; onAdvance: (to: KitchenStatus) => void }) {
  const next = NEXT_STEP[item.kitchenStatus];
  const done = item.kitchenStatus === "READY" || item.kitchenStatus === "SERVED";
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="font-display text-xl font-semibold text-cocoa tabular">{item.quantity}</span>
      <div className="min-w-0 flex-1">
        <p className={cn("font-medium", done && "text-muted line-through decoration-olive/60")}>{item.itemName}</p>
        {item.modifiers.length > 0 && <p className="text-xs text-muted">{item.modifiers.map((m) => m.name).join(" · ")}</p>}
        {item.note && <p className="mt-0.5 text-xs font-medium text-brick">⚑ {item.note}</p>}
      </div>
      {next ? (
        <Button size="sm" variant={item.kitchenStatus === "PREPARING" ? "primary" : "secondary"} onClick={() => onAdvance(next.to)}>
          {next.label}
        </Button>
      ) : (
        <StatusBadge label={labelOf(KITCHEN_STATUS, item.kitchenStatus)} />
      )}
    </li>
  );
}

interface TicketCardProps {
  ticket: KitchenTicketDto;
  now: number;
  onAdvance: (item: OrderItemDto, to: KitchenStatus) => void;
  onComplete: () => void;
}

function TicketCard({ ticket, now, onAdvance, onComplete }: TicketCardProps) {
  const waited = minutesSince(ticket.sentAt, now);
  const tone = waited >= LATE_MINUTES ? "bg-brick text-white" : waited >= WARN_MINUTES ? "bg-amber text-white" : "bg-espresso text-cream";
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className={cn("flex items-center justify-between px-4 py-3", tone)}>
        <div>
          <p className="font-display text-lg font-semibold">{ticket.tableNumber ? `Bàn ${ticket.tableNumber}` : "Mang đi"}</p>
          <p className="text-[11px] opacity-80">
            {KITCHEN_STATION[ticket.kitchenStation] ?? ticket.kitchenStation} · phiếu #{ticket.ticketNumber}
          </p>
        </div>
        <span className="flex items-center gap-1 text-sm font-semibold tabular" title="Số phút đã chờ">
          <Clock className="size-4" /> {waited}′
        </span>
      </div>
      <ul className="flex-1 divide-y divide-line px-4">
        {ticket.items.map((item) => (
          <ItemRow key={item.id} item={item} onAdvance={(to) => onAdvance(item, to)} />
        ))}
      </ul>
      <div className="border-t border-line p-3">
        <Button variant="ghost" size="sm" className="w-full" onClick={onComplete}>
          <Check className="size-4" /> Hoàn tất cả phiếu
        </Button>
      </div>
    </Card>
  );
}

export default function KitchenPage() {
  const { branch } = useSession();
  const [station, setStation] = useState<string | null>(null);
  const tickets = useApiList<KitchenTicketDto>(`/kitchen/tickets${qs({ branchId: branch?.id, station })}`, REFRESH_MS);
  const { run } = useAction();
  const now = useNow(15_000);

  const advance = (item: OrderItemDto, to: KitchenStatus) =>
    run(async () => {
      await apiSend("PATCH", `/kitchen/items/${item.id}/status`, { kitchenStatus: to });
      tickets.reload();
    });

  const complete = (ticket: KitchenTicketDto) =>
    run(async () => {
      await apiSend("POST", `/kitchen/tickets/${ticket.id}/complete`);
      tickets.reload();
    }, `Phiếu ${ticket.tableNumber ? `bàn ${ticket.tableNumber}` : ticket.orderCode} đã xong`);

  const stationFilters = [null, ...Object.keys(KITCHEN_STATION)].map((s) => (
    <button
      key={s ?? "all"}
      type="button"
      onClick={() => setStation(s)}
      aria-pressed={station === s}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-sm transition-colors",
        station === s ? "bg-espresso text-cream" : "bg-white text-muted ring-1 ring-line hover:text-espresso",
      )}
    >
      {s ? KITCHEN_STATION[s] : "Tất cả trạm"}
    </button>
  ));

  let body;
  if (tickets.error && !tickets.data) body = <ErrorState message={tickets.error} onRetry={tickets.reload} />;
  else if (tickets.loading) body = <Loading />;
  else if (!tickets.items.length) body = <EmptyState title="Bếp đang rảnh" description="Chưa có phiếu nào cần làm." />;
  else
    body = (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {tickets.items.map((t) => (
          <TicketCard key={t.id} ticket={t} now={now} onAdvance={advance} onComplete={() => complete(t)} />
        ))}
      </div>
    );

  return (
    <>
      <PageHeader
        eyebrow="Vận hành"
        title="Màn hình bếp"
        description={`Tự làm mới mỗi ${REFRESH_MS / 1000} giây. Phiếu chuyển vàng sau ${WARN_MINUTES} phút, đỏ sau ${LATE_MINUTES} phút.`}
        actions={stationFilters}
      />
      {body}
    </>
  );
}
