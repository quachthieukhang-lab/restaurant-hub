"use client";

import type { PosMenuItemDto } from "@restaurant-hub/shared";
import { useMemo, useState } from "react";
import { cn } from "@/components/ui/cn";
import { DishImage } from "@/components/ui/dish-image";
import { SearchInput } from "@/components/ui/field";
import { formatVnd } from "@/lib/format";

export function MenuGrid({ items, onPick }: { items: PosMenuItemDto[]; onPick: (item: PosMenuItemDto) => void }) {
  const categories = useMemo(() => [...new Set(items.map((i) => i.categoryName))], [items]);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (!category || i.categoryName === category) &&
      (!q || i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)),
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[null, ...categories].map((c) => (
          <button
            key={c ?? "all"}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm transition-colors",
              category === c ? "bg-espresso text-cream" : "bg-white text-muted ring-1 ring-line hover:text-espresso",
            )}
          >
            {c ?? "Tất cả"}
          </button>
        ))}
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} className="ml-auto w-44" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={!item.isAvailable}
            onClick={() => onPick(item)}
            className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-left shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-caramel disabled:pointer-events-none disabled:opacity-40"
          >
            <DishImage
              src={item.imageUrl}
              name={item.name}
              sizes="(min-width: 1536px) 15vw, (min-width: 640px) 20vw, 45vw"
              className="aspect-[4/3] w-full"
            />
            <span className="flex flex-1 flex-col p-3.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-caramel-ink">{item.categoryName}</span>
              <span className="mt-1 line-clamp-2 font-display text-[15px] font-semibold leading-snug">{item.name}</span>
              <span className="mt-auto pt-3 text-sm font-medium text-cocoa tabular">{formatVnd(item.price)}</span>
              {!item.isAvailable && <span className="text-[11px] text-brick">Tạm hết</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
