"use client";

import type { DashboardDto } from "@restaurant-hub/shared";
import Link from "next/link";
import { RevenueByHour } from "@/components/dashboard/revenue-by-hour";
import { useSession } from "@/components/shell/session-context";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Section, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { useApi } from "@/hooks/use-api";
import { qs } from "@/lib/api-client";
import { formatVnd } from "@/lib/format";

const REFRESH_MS = 30_000;

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
}

export default function DashboardPage() {
  const { branch, employee } = useSession();
  const { data, error, loading, reload } = useApi<DashboardDto>(`/dashboard${qs({ branchId: branch?.id })}`, REFRESH_MS);
  const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting()}${employee ? `, ${employee.fullName.split(" ").at(-1)}` : ""}`}
        description={`Tình hình hôm nay tại ${branch?.name}.`}
      />
      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading || !data ? (
        <Loading />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard accent label="Doanh thu hôm nay" value={formatVnd(data.revenue)} hint={`${data.paidOrders} đơn đã thanh toán`} />
            <StatCard label="Giá trị trung bình / đơn" value={formatVnd(data.averageTicket)} hint={`${data.guests} lượt khách`} />
            <StatCard label="Bàn đang phục vụ" value={`${data.occupiedTables}/${data.totalTables}`} hint={`${data.openOrders} đơn đang mở`} />
            <StatCard label="Đặt bàn sắp tới" value={String(data.upcomingReservations)} hint="còn lại trong hôm nay" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Section title="Doanh thu theo giờ" className="xl:col-span-2">
              {data.revenueByHour.length ? (
                <RevenueByHour data={data.revenueByHour} />
              ) : (
                <EmptyState title="Chưa có doanh thu" description="Các đơn đã thanh toán trong ngày sẽ hiện ở đây." />
              )}
            </Section>

            <Section title="Món bán chạy">
              {data.topItems.length ? (
                <ol className="space-y-3">
                  {data.topItems.map((item, i) => (
                    <li key={item.itemId} className="flex items-center gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sand font-display text-sm text-cocoa">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{item.name}</span>
                      <span className="text-right text-xs text-muted tabular">
                        <span className="block font-medium text-espresso">{item.quantity} phần</span>
                        {formatVnd(item.revenue)}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState title="Chưa có món nào" />
              )}
            </Section>
          </div>

          {data.lowStockItems > 0 && (
            <Link
              href="/inventory"
              className="flex items-center justify-between rounded-2xl border border-amber/30 bg-amber-soft px-5 py-4 text-sm text-amber hover:border-amber/60"
            >
              <span>
                <Badge tone="amber">Cảnh báo kho</Badge>
                <span className="ml-3">{data.lowStockItems} nguyên liệu dưới mức tồn tối thiểu</span>
              </span>
              <span className="font-medium">Xem kho →</span>
            </Link>
          )}
        </div>
      )}
    </>
  );
}
