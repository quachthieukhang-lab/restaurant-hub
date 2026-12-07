import { Table, type TableColumnsType } from "antd";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
}

const PAGE_SIZE = 20;

/** Bảng antd: tự phân trang khi quá PAGE_SIZE dòng, cuộn ngang trên màn hẹp. */
export function DataTable<T extends object>({ columns, rows, rowKey, onRowClick }: DataTableProps<T>) {
  const antColumns: TableColumnsType<T> = columns.map((c) => ({
    key: c.key,
    title: c.header,
    align: c.align,
    className: c.align === "right" ? `tabular ${c.className ?? ""}` : c.className,
    render: (_: unknown, row: T) => c.render(row),
  }));

  return (
    <Table<T>
      columns={antColumns}
      dataSource={rows}
      rowKey={rowKey}
      size="middle"
      scroll={{ x: "max-content" }}
      pagination={rows.length > PAGE_SIZE ? { pageSize: PAGE_SIZE, showSizeChanger: false } : false}
      onRow={onRowClick ? (row) => ({ onClick: () => onRowClick(row), className: "cursor-pointer" }) : undefined}
    />
  );
}
