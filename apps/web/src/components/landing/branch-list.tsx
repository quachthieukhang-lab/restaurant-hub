import { Clock, MapPin, Phone } from "lucide-react";
import Image from "next/image";
import { getPublicHome, telHref } from "./public-home";
import { ReservationForm } from "./reservation-form";

/** Ảnh minh hoạ chi nhánh (bảng branch chưa có cột ảnh), lặp lại nếu nhiều chi nhánh hơn. */
const BRANCH_PHOTOS = ["/images/site/branch-1.jpg", "/images/site/branch-2.jpg"];

function mapsHref(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function BranchListSkeleton() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]" aria-hidden>
      <div className="h-96 animate-pulse bg-smoke" />
      <div className="h-96 animate-pulse bg-smoke" />
    </div>
  );
}

/** Form đặt bàn + danh sách chi nhánh (địa chỉ, giờ mở cửa, gọi điện). */
export async function BranchList() {
  const home = await getPublicHome();

  if (!home || home.branches.length === 0) {
    return <p className="text-ivory/60">Chưa tải được thông tin chi nhánh. Vui lòng thử lại sau.</p>;
  }

  return (
    <div className="grid gap-16 lg:grid-cols-[1.1fr_1fr]">
      <ReservationForm branches={home.branches} />

      <div className="space-y-10">
        {home.branches.map((branch, i) => (
          <article key={branch.id} className="group grid grid-cols-[8rem_1fr] gap-6 border-t border-gold/20 pt-6">
            <div className="relative aspect-square overflow-hidden">
              <Image
                src={BRANCH_PHOTOS[i % BRANCH_PHOTOS.length]}
                alt={`Không gian ${branch.name}`}
                fill
                sizes="128px"
                className="object-cover opacity-80 grayscale-[30%] transition duration-700 group-hover:scale-105 group-hover:opacity-100 motion-reduce:transition-none"
              />
            </div>
            <div>
              <h3 className="font-display text-2xl text-ivory">{branch.name.replace(/^Saffron House\s*-\s*/, "")}</h3>
              <dl className="mt-3 space-y-2 text-sm text-ivory/65">
                <div className="flex gap-3">
                  <dt className="sr-only">Địa chỉ</dt>
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                  <dd>
                    <a
                      href={mapsHref(branch.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-ivory hover:underline"
                    >
                      {branch.address}
                    </a>
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="sr-only">Giờ mở cửa</dt>
                  <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                  <dd className="tabular">
                    {branch.openTime} – {branch.closeTime} hằng ngày
                  </dd>
                </div>
                {branch.phone && (
                  <div className="flex gap-3">
                    <dt className="sr-only">Điện thoại</dt>
                    <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <dd>
                      <a href={telHref(branch.phone)} className="tabular hover:text-ivory">
                        {branch.phone}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
