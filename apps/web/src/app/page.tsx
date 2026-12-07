import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { BranchList, BranchListSkeleton } from "@/components/landing/branch-list";
import { FeaturedMenu, MenuSkeleton } from "@/components/landing/featured-menu";
import { HeroPlate } from "@/components/landing/hero-plate";
import { SignatureDishes, SignatureSkeleton } from "@/components/landing/signature-dishes";

export const metadata: Metadata = {
  title: { absolute: "Saffron House · Fine Dining Sài Gòn" },
  description:
    "Nhà hàng fine dining tại TP.HCM: tôm hùm Alaska, bò Wagyu A5, cua hoàng đế và ẩm thực Việt tinh tuyển. Đặt bàn trực tuyến.",
};

// Nội dung mẫu cho nhà hàng demo; chỉnh lại theo thực tế trước khi dùng.
const PROMISES = [
  {
    title: "Nguyên liệu thượng hạng",
    image: "/images/site/market.jpg",
    body: "Hải sản sống nhập mỗi sáng, bò Wagyu và rau củ hữu cơ từ trang trại đối tác.",
  },
  {
    title: "Bếp mở, lửa lớn",
    image: "/images/site/kitchen.jpg",
    body: "Từng món hoàn thiện ngay khi gọi, trước mắt thực khách tại quầy bếp mở.",
  },
  {
    title: "Phục vụ tận bàn",
    image: "/images/site/family-meal.jpg",
    body: "Phòng riêng cho gia đình và đối tác, sommelier gợi ý rượu theo từng món.",
  },
];

const NAV = [
  { href: "#signature", label: "Signature" },
  { href: "#thuc-don", label: "Thực đơn" },
  { href: "#khong-gian", label: "Không gian" },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.4em] text-gold">
      <span aria-hidden className="h-px w-10 bg-gold/60" />
      {children}
    </p>
  );
}

function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-gold/10 bg-noir/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-5">
        <Link href="/" className="leading-none">
          <span className="font-display text-2xl italic tracking-wide text-ivory">Saffron House</span>
          <span className="ml-3 hidden text-[10px] uppercase tracking-[0.4em] text-gold sm:inline">Fine Dining</span>
        </Link>
        <nav
          aria-label="Trang chủ"
          className="ml-auto hidden items-center gap-9 text-xs uppercase tracking-[0.25em] text-ivory/70 md:flex"
        >
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="transition-colors hover:text-gold">
              {item.label}
            </a>
          ))}
        </nav>
        <a
          href="#dat-ban"
          className="ml-auto border border-gold px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold transition-colors hover:bg-gold hover:text-noir md:ml-0"
        >
          Đặt bàn
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative flex min-h-[100svh] items-end overflow-hidden">
      <Image
        src="/images/menu/lobster.jpg"
        alt="Tôm hùm Alaska thermidor"
        fill
        preload
        sizes="100vw"
        className="object-cover object-center"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-noir via-noir/85 to-noir/20" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-noir via-transparent to-noir/60" />

      <div className="relative mx-auto w-full max-w-7xl px-6 pb-24 pt-40">
        <Eyebrow>Sài Gòn · Ẩm thực Việt & quốc tế</Eyebrow>
        <h1
          id="hero-heading"
          className="mt-8 max-w-3xl font-display text-6xl leading-[0.95] text-ivory sm:text-7xl lg:text-[7.5rem]"
        >
          Yến tiệc
          <br />
          <span className="italic text-gold-soft">của hương vị.</span>
        </h1>
        <p className="mt-10 max-w-lg text-lg leading-relaxed text-ivory/70">
          Tôm hùm Alaska, bò Wagyu A5, cua hoàng đế cùng tinh hoa món Việt, phục vụ trong không gian riêng tư và tinh tế.
        </p>
        <div className="mt-12 flex flex-wrap items-center gap-8">
          <a
            href="#dat-ban"
            className="bg-gold px-10 py-4 text-xs font-semibold uppercase tracking-[0.3em] text-noir transition-colors hover:bg-gold-soft"
          >
            Đặt bàn ngay
          </a>
          <a href="#signature" className="group inline-flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-ivory">
            Món Signature
            <span aria-hidden className="h-px w-10 bg-ivory transition-all group-hover:w-16 group-hover:bg-gold" />
          </a>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ id, eyebrow, title, note }: { id: string; eyebrow: string; title: ReactNode; note?: string }) {
  return (
    <div className="mb-16 flex flex-wrap items-end justify-between gap-8">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 id={id} className="mt-6 max-w-2xl font-display text-5xl leading-[1.05] text-ivory md:text-6xl">
          {title}
        </h2>
      </div>
      {note && <p className="max-w-xs text-sm leading-relaxed text-ivory/50">{note}</p>}
    </div>
  );
}

function Signature() {
  return (
    <section id="signature" aria-labelledby="signature-heading" className="mx-auto max-w-7xl px-6 py-32">
      <SectionHeading
        id="signature-heading"
        eyebrow="Signature"
        title={
          <>
            Những món <span className="italic text-gold-soft">làm nên tên tuổi</span>
          </>
        }
        note="Phần lớn dành cho 2–4 người. Hải sản tính theo thời giá, vui lòng đặt trước để bếp chuẩn bị."
      />
      <Suspense fallback={<SignatureSkeleton />}>
        <SignatureDishes />
      </Suspense>
    </section>
  );
}

function ChefTable() {
  return (
    <section aria-labelledby="chef-heading" className="border-y border-gold/10 bg-onyx">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 py-28 lg:grid-cols-[1fr_1.1fr]">
        <HeroPlate />
        <div>
          <Eyebrow>Chef&apos;s table</Eyebrow>
          <h2 id="chef-heading" className="mt-6 font-display text-5xl leading-[1.05] text-ivory md:text-6xl">
            Tô phở <span className="italic text-gold-soft">bếp trưởng</span>
          </h2>
          <p className="mt-8 max-w-md leading-relaxed text-ivory/65">
            Nước dùng xương bò ninh 24 giờ, thăn Wagyu lát mỏng, bánh phở tráng tay mỗi sáng. Dọn trong bát men đen viền
            vàng, chỉ phục vụ tại quầy bếp mở, 12 suất mỗi tối.
          </p>
          <ol className="mt-12 grid gap-8 sm:grid-cols-3">
            {PROMISES.map((p, i) => (
              <li key={p.title} className="border-t border-gold/20 pt-5">
                <span className="tabular font-display text-sm italic text-gold">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-sm font-medium text-ivory">{p.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-ivory/50">{p.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Ambience() {
  return (
    <section id="khong-gian" aria-labelledby="ambience-heading" className="relative overflow-hidden">
      <div className="grid md:grid-cols-3">
        {PROMISES.map((p) => (
          <div key={p.title} className="relative aspect-[3/4] overflow-hidden md:aspect-[4/5]">
            <Image src={p.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover opacity-60 saturate-[0.8]" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-noir/55 px-6">
        <div className="flex max-w-3xl flex-col items-center text-center">
          <Eyebrow>Không gian</Eyebrow>
          <h2 id="ambience-heading" className="mt-8 font-display text-4xl leading-tight text-ivory md:text-6xl">
            “Một bữa tối đáng nhớ bắt đầu từ <span className="italic text-gold-soft">ánh nến</span> và kết thúc bằng câu
            chuyện.”
          </h2>
          <p className="mt-8 text-xs uppercase tracking-[0.3em] text-ivory/60">Phòng riêng 8–20 khách · Sảnh chính 120 chỗ</p>
        </div>
      </div>
    </section>
  );
}

function Menu() {
  return (
    <section id="thuc-don" aria-labelledby="menu-heading" className="mx-auto max-w-7xl px-6 py-32">
      <SectionHeading
        id="menu-heading"
        eyebrow="À la carte"
        title={
          <>
            Tinh hoa <span className="italic text-gold-soft">món Việt</span>
          </>
        }
        note="Thực đơn đầy đủ, rượu vang và món theo mùa được phục vụ tại nhà hàng."
      />
      <Suspense fallback={<MenuSkeleton />}>
        <FeaturedMenu />
      </Suspense>
    </section>
  );
}

function Reservation() {
  return (
    <section id="dat-ban" aria-labelledby="reservation-heading" className="border-t border-gold/10 bg-onyx">
      <div className="mx-auto max-w-7xl px-6 py-32">
        <SectionHeading
          id="reservation-heading"
          eyebrow="Đặt bàn"
          title={
            <>
              Giữ cho quý khách <span className="italic text-gold-soft">một chỗ ngồi</span>
            </>
          }
          note="Gửi yêu cầu trực tuyến, nhà hàng gọi lại xác nhận trong ít phút. Nhóm trên 12 khách vui lòng gọi trực tiếp."
        />
        <Suspense fallback={<BranchListSkeleton />}>
          <BranchList />
        </Suspense>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-gold/10 bg-noir text-ivory/50">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-xs uppercase tracking-[0.2em]">
        <p>
          <span className="font-display text-xl normal-case italic tracking-normal text-ivory">Saffron House</span>
          <span className="ml-3 text-gold">Fine Dining</span>
        </p>
        <div className="flex gap-8">
          <Link href="/anh-minh-hoa" className="hover:text-ivory">
            Nguồn ảnh
          </Link>
          <Link href="/login" className="hover:text-ivory">
            Khu vực nhân viên
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-noir text-ivory selection:bg-gold selection:text-noir">
      <SiteHeader />
      <main>
        <Hero />
        <Signature />
        <ChefTable />
        <Ambience />
        <Menu />
        <Reservation />
      </main>
      <SiteFooter />
    </div>
  );
}
