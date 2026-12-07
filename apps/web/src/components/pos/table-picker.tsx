"use client";

import type { TableDto } from "@restaurant-hub/shared";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/components/ui/cn";

export type Target = { kind: "table"; table: TableDto } | { kind: "takeaway" };

const STATUS_STYLE: Record<string, string> = {
  AVAILABLE: "border-line bg-white hover:border-caramel",
  OCCUPIED: "border-cocoa/30 bg-cocoa text-cream",
  RESERVED: "border-teal/30 bg-teal-soft text-teal",
  CLEANING: "border-amber/30 bg-amber-soft text-amber",
};

interface Props {
  tables: TableDto[];
  selected: Target | null;
  onSelect: (target: Target) => void;
}

export function TablePicker({ tables, selected, onSelect }: Props) {
  const areas = [...new Set(tables.map((t) => t.areaName))];
  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => onSelect({ kind: "takeaway" })}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors",
          selected?.kind === "takeaway" ? "border-caramel bg-sand font-medium" : "border-line bg-white hover:border-caramel",
        )}
      >
        <ShoppingBag className="size-4 text-caramel-ink" /> Mang đi
      </button>
      {areas.map((area) => (
        <div key={area}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{area}</p>
          <div className="grid grid-cols-3 gap-2">
            {tables
              .filter((t) => t.areaName === area)
              .map((t) => {
                const active = selected?.kind === "table" && selected.table.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelect({ kind: "table", table: t })}
                    aria-pressed={active}
                    className={cn(
                      "rounded-xl border px-1 py-2 text-center transition-all",
                      STATUS_STYLE[t.status] ?? STATUS_STYLE.AVAILABLE,
                      active && "ring-2 ring-caramel ring-offset-2 ring-offset-cream",
                    )}
                  >
                    <span className="block font-display text-base font-semibold">{t.tableNumber}</span>
                    <span className="block text-[10px] opacity-75">{t.capacity} chỗ</span>
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
