"use client";

import type { PosMenuItemDto } from "@restaurant-hub/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { formatVnd } from "@/lib/format";
import { defaultOptionIds } from "./cart";

interface Props {
  item: PosMenuItemDto;
  onClose: () => void;
  onConfirm: (optionIds: number[], note?: string) => void;
}

export function ItemOptionsModal({ item, onClose, onConfirm }: Props) {
  const [selected, setSelected] = useState<number[]>(() => defaultOptionIds(item));
  const [note, setNote] = useState("");

  const toggle = (groupId: number, optionId: number) => {
    const group = item.modifierGroups.find((g) => g.id === groupId);
    if (!group) return;
    const groupIds = group.options.map((o) => o.id);
    setSelected((current) => {
      if (current.includes(optionId)) return current.filter((id) => id !== optionId);
      if (group.maxSelect === 1) return [...current.filter((id) => !groupIds.includes(id)), optionId];
      const inGroup = current.filter((id) => groupIds.includes(id)).length;
      return inGroup >= group.maxSelect ? current : [...current, optionId];
    });
  };

  const missing = item.modifierGroups.some((g) => g.options.filter((o) => selected.includes(o.id)).length < g.minSelect);
  const extra = item.modifierGroups
    .flatMap((g) => g.options)
    .filter((o) => selected.includes(o.id))
    .reduce((sum, o) => sum + o.extraPrice, 0);

  return (
    <Modal
      open
      title={item.name}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button disabled={missing} onClick={() => onConfirm(selected, note.trim() || undefined)}>
            Thêm · {formatVnd(item.price + extra)}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {item.description && <p className="text-sm text-muted">{item.description}</p>}
        {item.modifierGroups.map((group) => (
          <fieldset key={group.id}>
            <legend className="mb-2 text-sm font-medium">
              {group.name}
              <span className="ml-2 text-xs font-normal text-muted">
                {group.minSelect > 0 ? "Bắt buộc" : "Tùy chọn"} · tối đa {group.maxSelect}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {group.options.map((o) => {
                const on = selected.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(group.id, o.id)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                      on ? "border-cocoa bg-cocoa text-cream" : "border-line bg-white hover:border-caramel",
                    )}
                  >
                    {o.name}
                    {o.extraPrice > 0 && <span className="ml-1 opacity-75">+{formatVnd(o.extraPrice)}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <Field label="Ghi chú cho bếp">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: ít hành, không rau mùi" maxLength={255} />
        </Field>
      </div>
    </Modal>
  );
}
