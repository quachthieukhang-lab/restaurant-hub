"use client";

import type { PublicHomeDto, PublicReservationDto } from "@restaurant-hub/shared";
import { Button, DatePicker, Form, Input, Select, TimePicker } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { AntdProvider } from "@/components/ui/antd-provider";
import { ApiError, apiSend } from "@/lib/api-client";

type Branch = PublicHomeDto["branches"][number];
type Status = { kind: "idle" } | { kind: "sending" } | { kind: "error"; message: string };

interface Values {
  branchId: number;
  date: Dayjs;
  time: Dayjs;
  fullName: string;
  phone: string;
  guestCount: number;
  note?: string;
}

const MAX_GUESTS = 12;
const GUEST_OPTIONS = Array.from({ length: MAX_GUESTS }, (_, i) => ({ value: i + 1, label: `${i + 1} khách` }));
const DEFAULT_HOUR = 19;
const MINUTE_STEP = 15;
const PHONE_PATTERN = /^(\+84|0)[0-9 ]{9,12}$/;
const LABEL = "text-[11px] uppercase tracking-[0.3em] text-ivory/50";

function formatArrival(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeStyle: "short" }).format(new Date(iso));
}

function Confirmation({ reservation }: { reservation: PublicReservationDto }) {
  return (
    <div role="status" className="border border-gold/40 p-10 text-center">
      <p className={LABEL}>Đã nhận yêu cầu</p>
      <p className="mt-4 font-display text-3xl text-ivory">Hẹn gặp quý khách</p>
      <p className="mt-4 text-sm leading-relaxed text-ivory/70">
        {reservation.branchName} · {reservation.guestCount} khách
        <br />
        {formatArrival(reservation.arrivalTime)}
      </p>
      <p className="mt-6 text-xs text-ivory/50">Nhà hàng sẽ gọi điện xác nhận trong ít phút.</p>
    </div>
  );
}

function toPayload(v: Values) {
  const arrival = v.date.hour(v.time.hour()).minute(v.time.minute()).second(0).millisecond(0);
  return {
    branchId: v.branchId,
    fullName: v.fullName.trim(),
    phone: v.phone.replace(/\s/g, ""),
    arrivalTime: arrival.toISOString(),
    guestCount: v.guestCount,
    specialRequest: v.note?.trim() || null,
  };
}

/** Khách tự gửi yêu cầu đặt bàn; nhà hàng gọi lại xác nhận. Form antd theme tối (noir). */
function ReservationFormInner({ branches }: { branches: Branch[] }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [done, setDone] = useState<PublicReservationDto | null>(null);

  if (done) return <Confirmation reservation={done} />;

  const tomorrow = dayjs().add(1, "day").startOf("day");
  const handleFinish = async (values: Values) => {
    setStatus({ kind: "sending" });
    try {
      const reservation = await apiSend<PublicReservationDto>("POST", "/public/reservations", toPayload(values));
      if (reservation) setDone(reservation);
      setStatus({ kind: "idle" });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Không gửi được, vui lòng gọi điện cho nhà hàng";
      setStatus({ kind: "error", message });
    }
  };

  return (
    <Form<Values>
      layout="vertical"
      requiredMark={false}
      variant="underlined"
      onFinish={handleFinish}
      initialValues={{ branchId: branches[0]?.id, date: tomorrow, time: tomorrow.hour(DEFAULT_HOUR), guestCount: 2 }}
      className="grid gap-x-8 sm:grid-cols-2"
    >
      <Form.Item name="branchId" label={<span className={LABEL}>Chi nhánh</span>} className="sm:col-span-2" rules={[{ required: true }]}>
        <Select options={branches.map((b) => ({ value: b.id, label: `${b.name} · ${b.openTime}–${b.closeTime}` }))} />
      </Form.Item>
      <Form.Item name="date" label={<span className={LABEL}>Ngày</span>} rules={[{ required: true, message: "Chọn ngày đến" }]}>
        <DatePicker format="DD/MM/YYYY" disabledDate={(d) => d.isBefore(tomorrow, "day")} className="w-full" />
      </Form.Item>
      <Form.Item name="time" label={<span className={LABEL}>Giờ</span>} rules={[{ required: true, message: "Chọn giờ đến" }]}>
        <TimePicker format="HH:mm" minuteStep={MINUTE_STEP} needConfirm={false} className="w-full" />
      </Form.Item>
      <Form.Item
        name="fullName"
        label={<span className={LABEL}>Họ tên</span>}
        rules={[{ required: true, min: 2, whitespace: true, message: "Nhập họ tên (ít nhất 2 ký tự)" }]}
      >
        <Input maxLength={120} autoComplete="name" />
      </Form.Item>
      <Form.Item
        name="phone"
        label={<span className={LABEL}>Số điện thoại</span>}
        rules={[{ required: true, pattern: PHONE_PATTERN, message: "Số điện thoại Việt Nam, ví dụ 0901 234 567" }]}
      >
        <Input type="tel" autoComplete="tel" />
      </Form.Item>
      <Form.Item name="guestCount" label={<span className={LABEL}>Số khách</span>}>
        <Select options={GUEST_OPTIONS} />
      </Form.Item>
      <Form.Item name="note" label={<span className={LABEL}>Yêu cầu riêng</span>}>
        <Input maxLength={400} placeholder="Sinh nhật, phòng riêng…" />
      </Form.Item>

      <div className="mt-2 flex flex-wrap items-center gap-6 sm:col-span-2">
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          loading={status.kind === "sending"}
          className="h-auto px-10 py-4 text-xs uppercase tracking-[0.3em]"
        >
          {status.kind === "sending" ? "Đang gửi…" : "Gửi yêu cầu"}
        </Button>
        {status.kind === "error" && (
          <p role="alert" className="text-sm text-[#e8a08f]">
            {status.message}
          </p>
        )}
      </div>
    </Form>
  );
}

export function ReservationForm({ branches }: { branches: Branch[] }) {
  return (
    <AntdProvider tone="noir">
      <ReservationFormInner branches={branches} />
    </AntdProvider>
  );
}
