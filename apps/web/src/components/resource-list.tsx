"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/field";
import { EmptyState, ErrorState, Loading } from "@/components/ui/states";
import { type Column, DataTable } from "@/components/ui/table";
import { useApiList } from "@/hooks/use-api";
import { qs } from "@/lib/api-client";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type Query = Record<string, string | number | boolean | undefined | null>;

interface ResourceListProps<T extends object> {
  /** Endpoint danh sách, ví dụ "/customers". */
  path: string;
  /** Bộ lọc thêm (branchId, status...). */
  query?: Query;
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  /** Bộ lọc / nút đặt cạnh ô tìm kiếm. */
  toolbar?: ReactNode;
  searchable?: boolean;
  emptyTitle?: string;
  /** Tăng giá trị để buộc tải lại (sau khi tạo / sửa). API bỏ qua tham số lạ `v`. */
  version?: number;
}

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

export function ResourceList<T extends object>({
  path,
  query,
  columns,
  rowKey,
  onRowClick,
  toolbar,
  searchable = true,
  emptyTitle = "Chưa có dữ liệu",
  version = 0,
}: ResourceListProps<T>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim(), SEARCH_DEBOUNCE_MS);
  const list = useApiList<T>(`${path}${qs({ ...query, q, page, limit: PAGE_SIZE, v: version || undefined })}`);

  const total = list.meta?.total ?? list.items.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  let body: ReactNode;
  if (list.error && !list.data) {
    body = (
      <div className="p-5">
        <ErrorState message={list.error} onRetry={list.reload} />
      </div>
    );
  } else if (list.loading) {
    body = <Loading />;
  } else if (!list.items.length) {
    body = (
      <div className="p-5">
        <EmptyState title={emptyTitle} />
      </div>
    );
  } else {
    body = <DataTable columns={columns} rows={list.items} rowKey={rowKey} onRowClick={onRowClick} />;
  }

  return (
    <Card>
      {(searchable || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          {searchable && (
            <SearchInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          )}
          {toolbar}
        </div>
      )}
      {body}
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
          <span>
            {total} mục · trang {page}/{pages}
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Trang trước">
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Trang sau">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
