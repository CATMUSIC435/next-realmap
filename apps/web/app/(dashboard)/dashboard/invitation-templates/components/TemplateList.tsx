'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Edit, ExternalLink, Trash2, Mail, Plus, RefreshCw } from 'lucide-react';
import type { InvitationTemplate } from '@dxmd/db/schema';
import { DataTable, type DataTableColumnDef } from '@dxmd/ui/data-table';
import { formatDateVi } from '@dxmd/shared/utils';
import { useTemplateStore } from '../store';

export default function TemplateList() {
  const router = useRouter();
  const { templates, openModal, deleteTemplate } = useTemplateStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleDelete = useCallback(
    async (id: number) => {
      if (!confirm('Bạn có chắc chắn muốn xóa mẫu này không?')) return;
      const res = await deleteTemplate(id);
      if (res.success) {
        alert('Xóa thành công');
        router.refresh();
      } else {
        alert(res.error || 'Có lỗi xảy ra khi xóa');
      }
    },
    [deleteTemplate, router]
  );

  const columns = useMemo<DataTableColumnDef<InvitationTemplate>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'ID',
        meta: {
          headerClassName: 'text-center w-16',
          cellClassName: 'text-center text-xs text-gray-500',
        },
      },
      {
        accessorKey: 'background_url',
        header: 'Ảnh nền',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: {
          headerClassName: 'text-center',
          cellClassName: 'text-center',
        },
        cell: ({ row }) =>
          row.original.background_url ? (
            <a
              href={row.original.background_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-[#c19d68]/10 text-[#c19d68] hover:bg-[#c19d68]/20 text-xs font-medium transition-colors"
            >
              Xem ảnh
            </a>
          ) : (
            <span className="text-gray-500 text-xs italic">Trống</span>
          ),
      },
      {
        accessorKey: 'name',
        header: 'Tên Mẫu',
        meta: { cellClassName: 'font-medium text-white' },
      },
      {
        accessorKey: 'slug',
        header: 'Đường dẫn (Slug)',
        cell: ({ row }) => `/invitations/${row.original.slug}`,
      },
      {
        id: 'config',
        header: 'Cấu hình',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: { cellClassName: 'text-gray-400' },
        cell: ({ row }) => {
          const template = row.original;
          return (
            <div className="flex gap-2 items-center whitespace-nowrap">
              {template.has_avatar ? (
                <span className="text-green-400/90 bg-green-400/10 px-2 py-0.5 rounded text-xs">Avatar: Bật</span>
              ) : (
                <span className="text-red-400/90 bg-red-400/10 px-2 py-0.5 rounded text-xs">Avatar: Tắt</span>
              )}
              {template.save_user_info !== false ? (
                <span className="text-blue-400/90 bg-blue-400/10 px-2 py-0.5 rounded text-xs">Lưu Data</span>
              ) : (
                <span className="text-yellow-400/90 bg-yellow-400/10 px-2 py-0.5 rounded text-xs">Không lưu</span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Thời gian',
        sortFn: (a, b) => {
          const tA = a.original.created_at ? new Date(a.original.created_at).getTime() : 0;
          const tB = b.original.created_at ? new Date(b.original.created_at).getTime() : 0;
          return tA - tB;
        },
        meta: { cellClassName: 'text-xs text-gray-400 whitespace-nowrap' },
        cell: ({ row }) => formatDateVi(row.original.created_at),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: { headerClassName: 'text-right' },
        cell: ({ row }) => {
          const template = row.original;
          return (
            <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
              <Link
                href={`/invitations/${template.slug}`}
                target="_blank"
                className="p-1.5 bg-green-500/10 text-green-400 hover:bg-green-500/30 rounded-md transition-colors"
                title="Xem trang hiển thị"
              >
                <ExternalLink size={16} />
              </Link>
              <button
                type="button"
                onClick={() => openModal(template)}
                className="p-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/30 rounded-md transition-colors"
                title="Sửa"
              >
                <Edit size={16} />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(template.id)}
                className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/30 rounded-md transition-colors"
                title="Xóa"
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        },
      },
    ],
    [openModal, handleDelete]
  );

  return (
    <DataTable
      data={templates}
      columns={columns}
      getRowId={(row) => String(row.id)}
      title="Quản lý Mẫu Thư Mời"
      icon={<Mail className="text-[#c19d68] shrink-0" size={18} />}
      searchable
      searchPlaceholder="Tìm tên mẫu, slug..."
      pageSize={10}
      pageSizeOptions={[10, 20, 50]}
      className="relative z-10"
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              router.refresh();
              setTimeout(() => setIsRefreshing(false), 500);
            }}
            className="flex items-center gap-2 bg-[#1a2d42] hover:bg-[#233a54] text-gray-300 text-sm px-3 sm:px-4 py-2 font-medium transition-all rounded-lg border border-white/10"
            title="Tải lại dữ liệu"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Tải lại</span>
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-gradient-to-r from-[#c19d68] to-[#ac8d45] hover:from-[#d3b27d] hover:to-[#c19d68] text-white text-sm px-3 sm:px-4 py-2 font-bold transition-all rounded-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus size={16} /> Thêm mới
          </button>
        </>
      }
    />
  );
}
