"use client";

import { Modal as AntModal } from "antd";
import type { ReactNode } from "react";

const WIDTH_DEFAULT = 512;
const WIDTH_WIDE = 768;

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** Hộp thoại antd (Esc, bấm nền, khoá cuộn, giữ focus). Không footer thì ẩn nút OK/Huỷ mặc định. */
export function Modal({ open, title, onClose, children, footer, wide }: ModalProps) {
  return (
    <AntModal
      open={open}
      title={title}
      onCancel={onClose}
      footer={footer ?? null}
      width={wide ? WIDTH_WIDE : WIDTH_DEFAULT}
      destroyOnHidden
      centered
    >
      {children}
    </AntModal>
  );
}
