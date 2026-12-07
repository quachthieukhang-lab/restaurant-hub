"use client";

import type { AuthUserDto } from "@restaurant-hub/shared";
import { type SubmitEvent, useState } from "react";
import { homeFor } from "@/components/shell/nav";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { apiSend } from "@/lib/api-client";

const DEMO_ACCOUNTS = [
  { email: "nv001@saffronhouse.example", role: "Quản trị" },
  { email: "nv002@saffronhouse.example", role: "Quản lý" },
  { email: "nv003@saffronhouse.example", role: "Thu ngân" },
  { email: "nv004@saffronhouse.example", role: "Phục vụ" },
  { email: "nv005@saffronhouse.example", role: "Bếp" },
];
const SHOW_DEMO_ACCOUNTS = process.env.NODE_ENV !== "production";

/**
 * Chỉ nhận đường dẫn cùng origin để tránh chuyển hướng ra trang ngoài.
 * Parse bằng URL thay vì so chuỗi: trình duyệt hiểu `/\evil.com` là `//evil.com`.
 */
function safeNext(user: AuthUserDto): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return homeFor(user);
  try {
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname === "/login") return homeFor(user);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return homeFor(user);
  }
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await apiSend<AuthUserDto>("POST", "/auth/login", { email: email.trim(), password });
      if (!user) throw new Error("Phản hồi rỗng từ máy chủ");
      window.location.assign(safeNext(user));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đăng nhập thất bại");
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <Field label="Email">
          <Input
            type="email"
            name="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ten@saffronhouse.example"
          />
        </Field>
        <Field label="Mật khẩu">
          <Input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {error && (
          <p role="alert" className="rounded-xl bg-brick-soft px-3.5 py-2.5 text-sm text-brick">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={!email || !password}>
          Đăng nhập
        </Button>
      </form>

      {SHOW_DEMO_ACCOUNTS && (
        <div className="mt-10 rounded-2xl border border-dashed border-latte bg-sand/40 px-4 py-4 text-xs text-muted">
          <p className="font-medium text-cocoa">Tài khoản demo (mật khẩu trong SEED_EMPLOYEE_PASSWORD)</p>
          <ul className="mt-2 space-y-1">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  onClick={() => setEmail(a.email)}
                  className="rounded text-left hover:text-cocoa hover:underline"
                >
                  {a.email}
                </button>{" "}
                · {a.role}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
