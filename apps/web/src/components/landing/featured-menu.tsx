import { DishImage } from "@/components/ui/dish-image";
import { formatVnd } from "@/lib/format";
import { getPublicHome } from "./public-home";

const SKELETON_ROWS = 6;

export function MenuSkeleton() {
  return (
    <ul className="grid gap-x-16 gap-y-10 md:grid-cols-2" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <li key={i} className="flex items-center gap-5">
          <div className="size-16 shrink-0 animate-pulse rounded-full bg-smoke" />
          <div className="h-6 flex-1 animate-pulse bg-smoke" />
        </li>
      ))}
    </ul>
  );
}

/** Thực đơn gọi món như tờ menu in: ảnh tròn · tên món · dòng chấm vàng · giá. */
export async function FeaturedMenu() {
  const home = await getPublicHome();

  if (!home || home.dishes.length === 0) {
    return (
      <p className="border border-dashed border-gold/30 px-6 py-10 text-center text-ivory/60">
        Thực đơn đang được cập nhật. Vui lòng liên hệ nhà hàng để nghe món hôm nay.
      </p>
    );
  }

  return (
    <ul className="grid gap-x-16 gap-y-10 md:grid-cols-2">
      {home.dishes.map((dish) => (
        <li key={dish.id} className="group flex gap-5">
          <DishImage
            src={dish.imageUrl}
            name={dish.name}
            sizes="64px"
            className="size-16 shrink-0 rounded-full bg-smoke ring-1 ring-gold/30 transition duration-500 group-hover:ring-gold"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-3">
              <h3 className="font-display text-xl text-ivory transition-colors group-hover:text-gold-soft">{dish.name}</h3>
              <span aria-hidden className="min-w-6 flex-1 translate-y-[-0.3em] border-b border-dotted border-gold/40" />
              <span className="tabular shrink-0 text-sm text-gold">{formatVnd(dish.price)}</span>
            </div>
            <p className="mt-1 text-[11px] uppercase tracking-[0.25em] text-ivory/55">{dish.categoryName}</p>
            {dish.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ivory/55">{dish.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
