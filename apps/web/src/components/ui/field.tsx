import { Input as AntInput, InputNumber, Select as AntSelect, DatePicker, TimePicker, type InputProps } from "antd";
import dayjs from "dayjs";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import type { TextAreaProps } from "antd/es/input";
import { cn } from "./cn";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Input(props: InputProps) {
  return <AntInput {...props} />;
}

export function Textarea({ className, ...rest }: TextAreaProps) {
  return <AntInput.TextArea autoSize={{ minRows: 3, maxRows: 8 }} className={className} {...rest} />;
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  "aria-label"?: string;
  /** Bật ô tìm trong danh sách dài (khách hàng…). */
  searchable?: boolean;
}

/** Select antd với giá trị chuỗi như <select> cũ; option value "" dùng làm "tất cả"/"chưa chọn". */
export function Select({ value, onChange, options, className, searchable, ...aria }: SelectProps) {
  return (
    <AntSelect
      value={value}
      onChange={onChange}
      options={options}
      className={cn("w-full", className)}
      popupMatchSelectWidth={false}
      showSearch={searchable ? { optionFilterProp: "label" } : undefined}
      {...aria}
    />
  );
}

const DATE_FORMAT = "YYYY-MM-DD";
const DATE_DISPLAY = "DD/MM/YYYY";
const TIME_FORMAT = "HH:mm";
const MINUTE_STEP = 15;

interface PickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  "aria-label"?: string;
  /** Ngày nhỏ nhất được chọn, dạng YYYY-MM-DD. */
  min?: string;
}

/** DatePicker antd, giá trị vào/ra là chuỗi YYYY-MM-DD ("" = chưa chọn) như <input type="date">. */
export function DateInput({ value, onChange, className, min, ...aria }: PickerProps) {
  return (
    <DatePicker
      value={value ? dayjs(value, DATE_FORMAT) : null}
      onChange={(d) => onChange(d ? d.format(DATE_FORMAT) : "")}
      format={DATE_DISPLAY}
      disabledDate={min ? (d) => d.isBefore(dayjs(min, DATE_FORMAT), "day") : undefined}
      className={cn("w-full", className)}
      {...aria}
    />
  );
}

/** TimePicker antd, giá trị chuỗi HH:mm, bước 15 phút. */
export function TimeInput({ value, onChange, className, ...aria }: Omit<PickerProps, "min">) {
  return (
    <TimePicker
      value={value ? dayjs(value, TIME_FORMAT) : null}
      onChange={(d) => onChange(d ? d.format(TIME_FORMAT) : "")}
      format={TIME_FORMAT}
      minuteStep={MINUTE_STEP}
      needConfirm={false}
      className={cn("w-full", className)}
      {...aria}
    />
  );
}

interface NumberInputProps {
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
  /** Hiện dấu chấm phân cách nghìn và hậu tố ₫. */
  money?: boolean;
}

const groupThousands = (v: string | number | undefined) => String(v ?? "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const stripGrouping = (v: string | undefined) => (v ?? "").replace(/\./g, "");

/** InputNumber antd; giữ giá trị dạng chuỗi để form cũ không đổi kiểu state ("" = để trống). */
export function NumberInput({ value, onChange, money, className, min, max, ...rest }: NumberInputProps) {
  return (
    <InputNumber<string>
      stringMode
      min={min === undefined ? undefined : String(min)}
      max={max === undefined ? undefined : String(max)}
      value={value === "" ? null : value}
      onChange={(v) => onChange(v ?? "")}
      formatter={money ? groupThousands : undefined}
      parser={money ? stripGrouping : undefined}
      suffix={money ? "₫" : undefined}
      className={cn("tabular w-full", className)}
      {...rest}
    />
  );
}

export function SearchInput({ className, ...rest }: InputProps) {
  return (
    <AntInput
      type="search"
      allowClear
      placeholder="Tìm kiếm…"
      prefix={<Search className="size-4 text-muted" aria-hidden />}
      className={cn("max-w-xs", className)}
      {...rest}
    />
  );
}
