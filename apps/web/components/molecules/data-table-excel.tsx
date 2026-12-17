'use client';

import { useMemo } from 'react';
import { DataTable, type DataTableColumnDef } from '@dxmd/ui/data-table';

export default function DataTableExcel<T extends Record<string, unknown>>({ data }: { data: T[] }) {
  const columns = useMemo<DataTableColumnDef<T>[]>(() => {
    if (!data || data.length === 0) return [];
    return Object.keys(data[0]).map((key) => ({
      id: key,
      accessorFn: (row) => String(row[key] ?? ''),
      header: () => <span className="capitalize">{key}</span>,
    }));
  }, [data]);

  if (!data || data.length === 0) {
    return <p className="text-gray-500">Không có dữ liệu</p>;
  }

  return (
    <DataTable
      data={data}
      columns={columns}
      variant="light"
      title="Dữ liệu Excel"
      searchable
      searchPlaceholder="Tìm kiếm trong bảng..."
      pageSize={15}
      pageSizeOptions={[15, 30, 50]}
      className="mt-4"
    />
  );
}
