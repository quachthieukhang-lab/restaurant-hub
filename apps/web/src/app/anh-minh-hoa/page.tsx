import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import credits from "../../../public/images/credits.json";

export const metadata: Metadata = {
  title: { absolute: "Nguồn ảnh minh hoạ · Saffron House" },
  robots: { index: false },
};

interface Credit {
  title: string;
  author: string;
  license: string;
  source: string;
}

/** Ghi công ảnh lấy từ Wikimedia Commons (bắt buộc với giấy phép CC BY / CC BY-SA). */
export default function ImageCreditsPage() {
  const entries = Object.entries(credits as Record<string, Credit>);

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <Link href="/" className="text-sm text-muted hover:text-cocoa">
        ← Về trang chủ
      </Link>
      <h1 className="mt-6 text-4xl text-espresso">Nguồn ảnh minh hoạ</h1>
      <p className="mt-3 max-w-prose text-sm text-muted">
        Ảnh trên trang là ảnh minh hoạ lấy từ Wikimedia Commons theo giấy phép mở, không phải ảnh chụp tại quán.
      </p>
      <ul className="mt-10 divide-y divide-line">
        {entries.map(([path, c]) => (
          <li key={path} className="flex items-center gap-4 py-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-sand">
              <Image src={path} alt="" fill sizes="64px" className="object-cover" />
            </div>
            <div className="min-w-0 text-sm">
              <a
                href={c.source}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate font-medium text-espresso hover:underline"
              >
                {c.title}
              </a>
              <p className="text-muted">
                {c.author} · {c.license}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
