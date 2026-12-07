"use client";

import { App } from "antd";
import { type ReactNode, useCallback } from "react";

type ToastKind = "success" | "error";

/** Giữ tên cũ cho AppShell; thông báo thật do <App> của antd trong AntdProvider đảm nhận. */
export function ToastProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useToast(): (kind: ToastKind, message: string) => void {
  const { message } = App.useApp();
  return useCallback((kind: ToastKind, text: string) => void message[kind](text), [message]);
}
