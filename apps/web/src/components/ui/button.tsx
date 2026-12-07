import { Button as AntButton, type ButtonProps as AntButtonProps } from "antd";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, Pick<AntButtonProps, "type" | "danger">> = {
  primary: { type: "primary" },
  secondary: { type: "default" },
  ghost: { type: "text" },
  danger: { type: "primary", danger: true },
};

const SIZES: Record<Size, AntButtonProps["size"]> = { sm: "small", md: "middle", lg: "large" };

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "color"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  type?: "button" | "submit" | "reset";
}

/** Nút antd giữ API cũ (variant/size/loading, type HTML). */
export function Button({ variant = "primary", size = "md", type = "button", loading, children, ...rest }: ButtonProps) {
  return (
    <AntButton {...rest} {...VARIANTS[variant]} size={SIZES[size]} htmlType={type} loading={loading} shape="round">
      {children}
    </AntButton>
  );
}
