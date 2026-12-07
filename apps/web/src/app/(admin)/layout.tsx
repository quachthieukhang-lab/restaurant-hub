import { AppShell } from "@/components/shell/app-shell";
import { AntdProvider } from "@/components/ui/antd-provider";

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <AntdProvider>
      <AppShell>{children}</AppShell>
    </AntdProvider>
  );
}
