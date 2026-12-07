import type { PublicHomeDto } from "@restaurant-hub/shared";
import { DishImage } from "@/components/ui/dish-image";
import { formatVnd } from "@/lib/format";
import { getPublicHome } from "./public-home";

type Dish = PublicHomeDto["dishes"][number];

export function SignatureSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2" aria-hidden>
      <div className="aspect-[4/5] animate-pulse bg-smoke md:row-span-2" />
      <div className="aspect-[16/10] animate-pulse bg-smoke" />
      <div className="aspect-[16/10] animate-pulse bg-smoke" />
    </div>
  );
}

function Numeral({ value }: { value: number }) {
  return <span className="tabular font-display text-sm italic text-gold">{String(value).padStart(2, "0")}</span>;
}

/** Món lớn nhất: ảnh cao, thông tin đè lên nền tối. */
function HeroDish({ dish }: { dish: Dish }) {
  return (
    <article className="group relative overflow-hidden md:row-span-2">
      <DishImage
        src={dish.imageUrl}
        name={dish.name}
        sizes="(min-width: 768px) 50vw, 100vw"
        className="aspect-[4/5] h-full w-full bg-smoke transition-transform duration-[1200ms] ease-out group-hover:scale-105 motion-reduce:transition-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-noir via-noir/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-8 md:p-12">
        <Numeral value={1} />
        <h3 className="mt-3 font-display text-4xl leading-[1.05] text-ivory md:text-6xl">{dish.name}</h3>
        {dish.description && <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/70">{dish.description}</p>}
        <p className="tabular mt-6 text-xs uppercase tracking-[0.3em] text-gold">{formatVnd(dish.price)}</p>
      </div>
    </article>
  );
}

function SideDish({ dish, index }: { dish: Dish; index: number }) {
  return (
    <article className="group grid grid-cols-[1fr_1.1fr] items-stretch gap-6 border-t border-gold/20 pt-6">
      <DishImage
        src={dish.imageUrl}
        name={dish.name}
        sizes="(min-width: 768px) 22vw, 45vw"
        className="aspect-[4/5] bg-smoke transition-transform duration-700 group-hover:scale-[1.02] motion-reduce:transition-none"
      />
      <div className="flex flex-col py-2">
        <Numeral value={index} />
        <h3 className="mt-3 font-display text-2xl leading-tight text-ivory md:text-3xl">{dish.name}</h3>
        {dish.description && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-ivory/60">{dish.description}</p>}
        <p className="tabular mt-auto pt-6 text-xs uppercase tracking-[0.3em] text-gold">{formatVnd(dish.price)}</p>
      </div>
    </article>
  );
}

/** Các món "khủng" của nhà hàng (món giá cao nhất trên thực đơn). */
export async function SignatureDishes() {
  const home = await getPublicHome();
  const signatures = home?.signatures ?? [];
  if (signatures.length === 0) return null;
  const [first, ...rest] = signatures;

  return (
    <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">
      <HeroDish dish={first} />
      <div className="grid gap-10">
        {rest.slice(0, 2).map((dish, i) => (
          <SideDish key={dish.id} dish={dish} index={i + 2} />
        ))}
      </div>
      {rest.length > 2 && (
        <div className="grid gap-10 md:col-span-2 md:grid-cols-3">
          {rest.slice(2).map((dish, i) => (
            <SideDish key={dish.id} dish={dish} index={i + 4} />
          ))}
        </div>
      )}
    </div>
  );
}
