"use client";

import type { CategoryDto, MenuItemDto, PosMenuItemDto } from "@restaurant-hub/shared";
import { DishImage } from "@/components/ui/dish-image";
import { useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { useSession } from "@/components/shell/session-context";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Select } from "@/components/ui/field";
import type { Column } from "@/components/ui/table";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { apiSend, qs } from "@/lib/api-client";
import { formatVnd } from "@/lib/format";
import { KITCHEN_STATION } from "@/lib/labels";

function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={cn("relative inline-block h-6 w-11 rounded-full transition-colors", on ? "bg-olive" : "bg-latte")}
    >
      <span className={cn("absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-5" : "translate-x-0.5")} />
    </button>
  );
}

export default function MenuPage() {
  const { branch } = useSession();
  const categories = useApiList<CategoryDto>("/menu/categories?limit=200");
  const pos = useApiList<PosMenuItemDto>(`/menu/pos${qs({ branchId: branch?.id })}`);
  const { run } = useAction();
  const [categoryId, setCategoryId] = useState("");
  const [version, setVersion] = useState(0);

  const availability = new Map(pos.items.map((i) => [i.id, i.isAvailable]));

  const toggleActive = (item: MenuItemDto) =>
    run(async () => {
      await apiSend("PATCH", `/menu/items/${item.id}`, { isActive: !item.isActive });
      setVersion((v) => v + 1);
      pos.reload();
    }, `${item.name}: ${item.isActive ? "ngừng kinh doanh" : "kinh doanh lại"}`);

  const toggleAvailable = (item: MenuItemDto) => {
    const nowAvailable = availability.get(item.id) ?? true;
    return run(async () => {
      await apiSend("PUT", `/menu/items/${item.id}/branches/${branch?.id}`, { isAvailable: !nowAvailable });
      pos.reload();
    }, `${item.name}: ${nowAvailable ? "tạm hết" : "còn món"} tại ${branch?.name}`);
  };

  const columns: Column<MenuItemDto>[] = [
    {
      key: "name",
      header: "Món",
      render: (i) => (
        <div className="flex items-center gap-3">
          <DishImage src={i.imageUrl} name={i.name} sizes="48px" className="size-12 shrink-0 rounded-xl" />
          <div>
            <p className="font-medium">{i.name}</p>
            <p className="text-xs text-muted">
              {i.sku} · {i.prepTimeMin} phút
            </p>
          </div>
        </div>
      ),
    },
    { key: "category", header: "Danh mục", render: (i) => i.categoryName },
    { key: "station", header: "Trạm bếp", render: (i) => <Badge>{KITCHEN_STATION[i.kitchenStation] ?? i.kitchenStation}</Badge> },
    { key: "options", header: "Tùy chọn", render: (i) => (i.modifierGroupIds.length ? `${i.modifierGroupIds.length} nhóm` : "—") },
    { key: "price", header: "Giá gốc", align: "right", render: (i) => formatVnd(i.basePrice) },
    {
      key: "available",
      header: "Còn món (CN)",
      align: "center",
      render: (i) => (
        <Toggle on={i.isActive && availability.get(i.id) !== false} label={`Còn món: ${i.name}`} onChange={() => toggleAvailable(i)} />
      ),
    },
    {
      key: "active",
      header: "Kinh doanh",
      align: "center",
      render: (i) => <Toggle on={i.isActive} label={`Kinh doanh: ${i.name}`} onChange={() => toggleActive(i)} />,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Quản lý"
        title="Thực đơn"
        description="“Còn món” áp dụng cho chi nhánh đang chọn; “Kinh doanh” áp dụng toàn hệ thống."
      />
      <ResourceList<MenuItemDto>
        path="/menu/items"
        query={{ categoryId }}
        columns={columns}
        rowKey={(i) => i.id}
        version={version}
        emptyTitle="Không có món nào"
        toolbar={
          <Select
            value={categoryId}
            onChange={setCategoryId}
            className="w-48"
            aria-label="Danh mục"
            options={[{ value: "", label: "Mọi danh mục" }, ...categories.items.map((c) => ({ value: String(c.id), label: c.name }))]}
          />
        }
      />
    </>
  );
}
