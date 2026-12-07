"use client";

import type { AttendanceDto, EmployeeDto, ShiftDto } from "@restaurant-hub/shared";
import { LogIn, LogOut } from "lucide-react";
import { type ReactNode, useState } from "react";
import { ResourceList } from "@/components/resource-list";
import { useSession } from "@/components/shell/session-context";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, Section } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { EmptyState, Loading } from "@/components/ui/states";
import type { Column } from "@/components/ui/table";
import { useAction } from "@/hooks/use-action";
import { useApiList } from "@/hooks/use-api";
import { useNow } from "@/hooks/use-now";
import { apiSend, qs } from "@/lib/api-client";
import { formatDate, formatTime, formatVnd, localDateString } from "@/lib/format";
import { EMPLOYEE_STATUS, labelOf } from "@/lib/labels";

const ATTENDANCE_TONE: Record<string, "olive" | "amber" | "brick"> = { PRESENT: "olive", LATE: "amber", ABSENT: "brick" };
const ATTENDANCE_TEXT: Record<string, string> = { PRESENT: "Đúng giờ", LATE: "Đi trễ", ABSENT: "Vắng" };

const EMPLOYEE_COLUMNS: Column<EmployeeDto>[] = [
  {
    key: "name",
    header: "Nhân viên",
    render: (e) => (
      <div>
        <p className="font-medium">{e.fullName}</p>
        <p className="text-xs text-muted">
          {e.code} · {e.email}
        </p>
      </div>
    ),
  },
  { key: "role", header: "Vai trò", render: (e) => <Badge tone="cocoa">{e.roleName}</Badge> },
  { key: "phone", header: "Điện thoại", render: (e) => e.phone },
  { key: "hired", header: "Vào làm", render: (e) => formatDate(e.hireDate) },
  { key: "rate", header: "Lương / giờ", align: "right", render: (e) => formatVnd(e.hourlyRate) },
  { key: "status", header: "Trạng thái", render: (e) => <StatusBadge label={labelOf(EMPLOYEE_STATUS, e.status)} /> },
];

function describeAttendance(a: AttendanceDto): string {
  const out = a.checkOut ? ` · ra ${formatTime(a.checkOut)}` : "";
  return `${a.shiftName} · vào ${formatTime(a.checkIn)}${out}`;
}

function AttendanceToday() {
  const { branch, employees } = useSession();
  const now = useNow(60_000);
  const date = now ? localDateString(new Date(now)) : null;
  const shifts = useApiList<ShiftDto>(`/shifts${qs({ branchId: branch?.id, limit: 50 })}`);
  const attendance = useApiList<AttendanceDto>(date ? `/attendance${qs({ branchId: branch?.id, date, limit: 200 })}` : null);
  const { run, pending } = useAction();
  const [shiftId, setShiftId] = useState("");
  const chosenShift = shiftId || String(shifts.items[0]?.id ?? "");

  const byEmployee = new Map(attendance.items.map((a) => [a.employeeId, a]));

  const checkIn = (e: EmployeeDto) =>
    run(async () => {
      await apiSend("POST", "/attendance/check-in", { employeeId: e.id, shiftId: Number(chosenShift) });
      attendance.reload();
    }, `${e.fullName} đã vào ca`);

  const checkOut = (a: AttendanceDto) =>
    run(async () => {
      await apiSend("POST", `/attendance/${a.id}/check-out`, {});
      attendance.reload();
    }, `${a.employeeName} đã ra ca`);

  let body: ReactNode;
  if (attendance.loading) body = <Loading />;
  else if (!employees.length) body = <EmptyState title="Chi nhánh chưa có nhân viên" />;
  else
    body = (
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {employees.map((e) => {
          const a = byEmployee.get(e.id);
          return (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-line bg-cream/60 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.fullName}</p>
                <p className="text-xs text-muted">{a ? describeAttendance(a) : e.roleName}</p>
              </div>
              {a && <Badge tone={ATTENDANCE_TONE[a.status] ?? "neutral"}>{ATTENDANCE_TEXT[a.status] ?? a.status}</Badge>}
              {!a && (
                <Button size="sm" variant="secondary" loading={pending} disabled={!chosenShift} onClick={() => checkIn(e)}>
                  <LogIn className="size-3.5" /> Vào ca
                </Button>
              )}
              {a && !a.checkOut && (
                <Button size="sm" variant="ghost" loading={pending} onClick={() => checkOut(a)}>
                  <LogOut className="size-3.5" /> Ra ca
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    );

  return (
    <Section
      title="Chấm công hôm nay"
      action={
        <Select
          value={chosenShift}
          onChange={setShiftId}
          className="w-56"
          aria-label="Ca làm"
          options={shifts.items.map((s) => ({ value: String(s.id), label: `${s.name} (${s.startTime}–${s.endTime})` }))}
        />
      }
    >
      {body}
    </Section>
  );
}

export default function StaffPage() {
  const { branch } = useSession();
  return (
    <>
      <PageHeader
        eyebrow="Quản lý"
        title="Nhân sự"
        description={`Đội ngũ và chấm công${branch ? ` tại ${branch.name}` : ""}. Vào ca trễ quá 10 phút được ghi nhận “đi trễ”.`}
      />
      <div className="space-y-6">
        <AttendanceToday />
        <ResourceList<EmployeeDto>
          path="/employees"
          query={{ branchId: branch?.id }}
          columns={EMPLOYEE_COLUMNS}
          rowKey={(e) => e.id}
          emptyTitle="Chưa có nhân viên"
        />
      </div>
    </>
  );
}
