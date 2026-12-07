import { formatCompactVnd, formatVnd } from "@/lib/format";

const OPEN_HOUR = 7;
const CLOSE_HOUR = 23;

/** Cột doanh thu theo giờ (một chuỗi: không legend, tiêu đề gọi tên chuỗi). */
export function RevenueByHour({ data }: { data: { hour: number; revenue: number }[] }) {
  const byHour = new Map(data.map((d) => [d.hour, d.revenue]));
  const hours = Array.from({ length: CLOSE_HOUR - OPEN_HOUR + 1 }, (_, i) => OPEN_HOUR + i);
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const peak = data.reduce((best, d) => (d.revenue > (best?.revenue ?? 0) ? d : best), null as null | { hour: number; revenue: number });

  return (
    <figure>
      <div className="relative flex h-48 items-end gap-[2px] border-b border-line" role="img" aria-label="Doanh thu theo giờ">
        {[0.5, 1].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line/70" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2.5 right-0 bg-white pl-1 text-[10px] text-muted tabular">{formatCompactVnd(max * f)}</span>
          </div>
        ))}
        {hours.map((hour) => {
          const value = byHour.get(hour) ?? 0;
          return (
            <div key={hour} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-[4px] bg-cocoa transition-colors group-hover:bg-caramel"
                style={{ height: value ? `${Math.max((value / max) * 100, 2)}%` : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-espresso px-2.5 py-1.5 text-xs text-cream shadow-lg group-hover:block">
                {hour}:00 · <span className="tabular">{formatVnd(value)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[2px] text-[10px] text-muted">
        {hours.map((hour) => (
          <span key={hour} className="flex-1 text-center tabular">
            {hour % 2 === 1 ? hour : ""}
          </span>
        ))}
      </div>
      {peak && (
        <figcaption className="mt-3 text-xs text-muted">
          Cao điểm: <span className="font-medium text-espresso">{peak.hour}:00</span> với {formatVnd(peak.revenue)}
        </figcaption>
      )}
    </figure>
  );
}
