import Image from "next/image";
import { cn } from "./cn";

interface DishImageProps {
  src: string | null;
  name: string;
  /** Gợi ý kích thước hiển thị cho `sizes` (vd "96px", "(min-width: 768px) 50vw, 100vw"). */
  sizes: string;
  className?: string;
  /** Tải sớm (ảnh nằm trên màn hình đầu tiên). */
  preload?: boolean;
}

/**
 * Ảnh món trong khung có sẵn kích thước (đặt bằng `className`, vd `aspect-[4/3] w-full`).
 * Ảnh nội bộ (`/images/...`) qua bộ tối ưu của Next; URL ngoài hiển thị nguyên bản.
 * Chưa có ảnh thì hiện ô màu với chữ cái đầu của món.
 */
export function DishImage({ src, name, sizes, className, preload }: DishImageProps) {
  return (
    <div className={cn("relative overflow-hidden bg-sand", className)}>
      {src ? (
        <Image
          src={src}
          alt={name}
          fill
          sizes={sizes}
          preload={preload}
          unoptimized={!src.startsWith("/")}
          className="object-cover"
        />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center font-display text-3xl italic text-latte">
          {name.charAt(0)}
        </span>
      )}
    </div>
  );
}
