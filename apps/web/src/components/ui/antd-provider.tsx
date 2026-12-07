"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App, ConfigProvider, theme, type ThemeConfig } from "antd";
import viVN from "antd/locale/vi_VN";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import type { ReactNode } from "react";

// Lịch của DatePicker hiện thứ/tháng tiếng Việt, tuần bắt đầu thứ Hai.
dayjs.locale("vi");

/** Token antd lấy từ bảng màu nâu trong globals.css để khu quản trị đồng bộ thương hiệu. */
const THEME: ThemeConfig = {
  token: {
    colorPrimary: "#7a4a2a",
    colorLink: "#7a4a2a",
    colorSuccess: "#4d6430",
    colorWarning: "#8a5a0e",
    colorError: "#a8432f",
    colorInfo: "#3d6b6b",
    colorText: "#2b1d14",
    colorTextSecondary: "#6f5b4c",
    colorBorder: "#e7dacb",
    colorBorderSecondary: "#efe5d8",
    colorBgLayout: "#faf6f1",
    borderRadius: 12,
    fontFamily: "var(--font-body), ui-sans-serif, system-ui, sans-serif",
  },
  components: {
    Button: { primaryShadow: "none" },
    Table: { headerBg: "#f2e9de", headerColor: "#6f5b4c", rowHoverBg: "#f7f0e7" },
    Modal: { contentBg: "#faf6f1", headerBg: "#faf6f1", footerBg: "#faf6f1" },
  },
};

/** Landing fine dining: nền tối, vàng champagne, góc vuông, input gạch chân. */
const NOIR_THEME: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: "#c9a56b",
    colorLink: "#e3cc9f",
    colorError: "#e8a08f",
    colorText: "#f4ede1",
    colorTextPlaceholder: "rgba(244, 237, 225, 0.3)",
    colorBorder: "rgba(201, 165, 107, 0.3)",
    colorBgContainer: "transparent",
    colorBgElevated: "#16110d",
    controlItemBgActive: "#2a211b",
    controlItemBgHover: "#2a211b",
    borderRadius: 0,
    controlHeight: 44,
    fontFamily: "var(--font-body), ui-sans-serif, system-ui, sans-serif",
  },
  components: {
    Button: { primaryColor: "#0c0907", fontWeight: 600 },
    Form: { labelColor: "rgba(244, 237, 225, 0.5)", labelFontSize: 11, verticalLabelPadding: "0 0 4px" },
  },
};

const THEMES = { admin: THEME, noir: NOIR_THEME } as const;

/**
 * Bọc antd cho App Router: registry gom CSS-in-JS khi SSR (tránh nháy giao diện),
 * `layer` đặt style antd vào @layer antd để utility Tailwind vẫn đè được.
 */
export function AntdProvider({ children, tone = "admin" }: { children: ReactNode; tone?: keyof typeof THEMES }) {
  return (
    <AntdRegistry layer>
      <ConfigProvider theme={THEMES[tone]} locale={viVN}>
        <App>{children}</App>
      </ConfigProvider>
    </AntdRegistry>
  );
}
