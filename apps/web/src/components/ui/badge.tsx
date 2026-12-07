import { Tag } from "antd";
import type { ReactNode } from "react";
import type { Tone } from "@/lib/labels";
import { cn } from "./cn";

const TONES: Record<Tone, string> = {
  neutral: "bg-sand text-muted",
  olive: "bg-olive-soft text-olive",
  amber: "bg-amber-soft text-amber",
  brick: "bg-brick-soft text-brick",
  teal: "bg-teal-soft text-teal",
  cocoa: "bg-latte/50 text-cocoa-dark",
};

/** Tag antd không viền, màu theo tone của hệ thống (Tailwind đè được nhờ @layer antd). */
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <Tag variant="filled" className={cn("me-0 rounded-full px-2.5 font-medium", TONES[tone], className)}>
      {children}
    </Tag>
  );
}

export function StatusBadge({ label }: { label: { text: string; tone: Tone } }) {
  return <Badge tone={label.tone}>{label.text}</Badge>;
}
