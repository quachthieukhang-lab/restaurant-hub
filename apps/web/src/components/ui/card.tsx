import { Card as AntCard } from "antd";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

const CARD_SHAPE = "rounded-[var(--radius-card)] border shadow-[var(--shadow-card)]";
/** Padding do className của nơi gọi quyết định (giữ hành vi cũ), nên bỏ padding body mặc định của antd. */
const NO_BODY_PADDING = { body: { padding: 0 } };

export function Card({ className, children, onClick, style }: HTMLAttributes<HTMLDivElement>) {
  return (
    <AntCard className={cn(CARD_SHAPE, "border-line", className)} styles={NO_BODY_PADDING} onClick={onClick} style={style}>
      {children}
    </AntCard>
  );
}

interface SectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Section({ title, action, children, className }: SectionProps) {
  return (
    <AntCard
      title={<h2 className="text-lg font-semibold">{title}</h2>}
      extra={action}
      className={cn(CARD_SHAPE, "border-line", className)}
    >
      {children}
    </AntCard>
  );
}

interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-caramel-ink">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold text-espresso md:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}

export function StatCard({ label, value, hint, accent }: StatCardProps) {
  return (
    <div className={cn(CARD_SHAPE, "p-5", accent ? "border-roast bg-roast text-cream" : "border-line bg-white")}>
      <p className={cn("text-xs font-medium uppercase tracking-wider", accent ? "text-latte" : "text-muted")}>{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tabular">{value}</p>
      {hint && <p className={cn("mt-1 text-xs", accent ? "text-latte" : "text-muted")}>{hint}</p>}
    </div>
  );
}
