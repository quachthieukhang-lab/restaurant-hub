import type { Metadata } from "next";
import Link from "next/link";
import { AntdProvider } from "@/components/ui/antd-provider";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập nhân viên" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-espresso px-14 py-12 text-cream lg:flex lg:flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-caramel/20 blur-3xl"
        />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 left-10 size-[22rem] rounded-full bg-cocoa/40 blur-3xl" />

        <Link href="/" className="relative">
          <span className="font-display text-3xl font-semibold italic">Saffron House</span>
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.35em] text-caramel">Restaurant Hub</span>
        </Link>

        <div className="relative mt-auto max-w-md">
          <p className="font-display text-4xl leading-tight">
            “Mỗi bữa cơm là một lần
            <span className="italic text-caramel"> về nhà</span>.”
          </p>
          <p className="mt-6 text-sm leading-relaxed text-latte/70">
            Khu vực dành cho nhân viên: bán hàng, bếp, đặt bàn, kho và quản lý. Mỗi người chỉ thấy những phần việc của
            vai trò mình.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 block lg:hidden">
            <span className="font-display text-2xl font-semibold italic text-cocoa">Saffron House</span>
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-caramel-ink">Nhân viên</p>
          <h1 className="mt-2 text-3xl text-espresso">Đăng nhập</h1>
          <p className="mt-2 text-sm text-muted">Dùng email công việc và mật khẩu được cấp.</p>
          <AntdProvider>
            <LoginForm />
          </AntdProvider>
        </div>
      </section>
    </main>
  );
}
