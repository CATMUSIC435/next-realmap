'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Edit2, Trash2, Check, X, RefreshCw } from 'lucide-react';
import { DataTable, type DataTableColumnDef } from '@dxmd/ui/data-table';
import { formatDateVi, getErrorMessage } from '@dxmd/shared/utils';
import { addInvitationAction, updateInvitationAction, deleteInvitationAction } from './actions';

export type InvitationRow = {
  id: number;
  slug: string;
  name: string;
  title: string;
  image_url: string | null;
  created_at: Date | null;
};

export default function AdminTable({ data }: { data: InvitationRow[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ name: '', title: '' });
  const [isAdding, setIsAdding] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', title: '' });
  const [isLoading, setIsLoading] = useState(false);

  const handleEdit = useCallback((inv: InvitationRow) => {
    setEditingId(inv.id);
    setEditForm({ name: inv.name, title: inv.title });
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
  }, []);

  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editForm.name.trim() || !editForm.title.trim()) {
        alert('Vui lòng điền đủ thông tin');
        return;
      }
      setIsLoading(true);
      try {
        await updateInvitationAction(id, editForm.name.trim(), editForm.title.trim());
        setEditingId(null);
        router.refresh();
      } catch (err) {
        alert('Lỗi cập nhật: ' + getErrorMessage(err));
      } finally {
        setIsLoading(false);
      }
    },
    [editForm.name, editForm.title, router]
  );

  const handleDelete = useCallback(
    async (id: number) => {
      if (!confirm('Bạn có chắc chắn muốn xóa thư mời này không?')) return;
      setIsLoading(true);
      try {
        await deleteInvitationAction(id);
        router.refresh();
      } catch (err) {
        alert('Lỗi xóa: ' + getErrorMessage(err));
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  const handleSaveAdd = async () => {
    if (!addForm.name.trim() || !addForm.title.trim()) {
      alert('Vui lòng điền đủ thông tin');
      return;
    }
    setIsLoading(true);
    try {
      await addInvitationAction(addForm.name.trim(), addForm.title.trim());
      setIsAdding(false);
      setAddForm({ name: '', title: '' });
      router.refresh();
    } catch (err) {
      alert('Lỗi thêm mới: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const columns = useMemo<DataTableColumnDef<InvitationRow>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'ID',
        meta: {
          headerClassName: 'w-16 text-center',
          cellClassName: 'text-center text-xs text-gray-500',
        },
      },
      {
        accessorKey: 'name',
        header: 'Họ và tên',
        meta: { cellClassName: 'font-medium text-white' },
        cell: ({ row }) => {
          const inv = row.original;
          return editingId === inv.id ? (
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full bg-[#0a1520] border border-[#c19d68] rounded-md px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#c19d68]"
            />
          ) : (
            inv.name
          );
        },
      },
      {
        accessorKey: 'title',
        header: 'Chức vụ',
        cell: ({ row }) => {
          const inv = row.original;
          return editingId === inv.id ? (
            <input
              type="text"
              value={editForm.title}
              onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full bg-[#0a1520] border border-[#c19d68] rounded-md px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#c19d68]"
            />
          ) : (
            inv.title
          );
        },
      },
      {
        accessorKey: 'image_url',
        header: 'Ảnh',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: {
          headerClassName: 'text-center',
          cellClassName: 'text-center',
        },
        cell: ({ row }) =>
          row.original.image_url ? (
            <a
              href={row.original.image_url}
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
        accessorKey: 'created_at',
        header: 'Ngày tạo',
        sortFn: (a, b) => {
          const tA = a.original.created_at ? new Date(a.original.created_at).getTime() : 0;
          const tB = b.original.created_at ? new Date(b.original.created_at).getTime() : 0;
          return tA - tB;
        },
        meta: { cellClassName: 'text-xs text-gray-400 whitespace-nowrap' },
        cell: ({ row }) => formatDateVi(row.original.created_at, { withTime: true }),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: { headerClassName: 'text-right' },
        cell: ({ row }) => {
          const inv = row.original;
          return (
            <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
              {editingId === inv.id ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSaveEdit(inv.id)}
                    disabled={isLoading}
                    className="p-1.5 bg-green-500/20 text-green-400 hover:bg-green-500/40 rounded-md transition-colors"
                    title="Lưu"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isLoading}
                    className="p-1.5 bg-gray-500/20 text-gray-400 hover:bg-gray-500/40 rounded-md transition-colors"
                    title="Hủy"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleEdit(inv)}
                    disabled={isLoading}
                    className="p-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/30 rounded-md transition-colors"
                    title="Sửa"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(inv.id)}
                    disabled={isLoading}
                    className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/30 rounded-md transition-colors"
                    title="Xóa"
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [editingId, editForm.name, editForm.title, isLoading, handleEdit, handleCancelEdit, handleSaveEdit, handleDelete]
  );

  const addRow = isAdding ? (
    <tr className="bg-[#c19d68]/10">
      <td className="px-4 py-3 text-center text-xs text-[#c19d68] font-bold">Mới</td>
      <td className="px-4 py-3">
        <input
          type="text"
          value={addForm.name}
          onChange={(e) => setAddForm((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Họ và tên..."
          className="w-full bg-[#0a1520] border border-white/20 rounded-md px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#c19d68] focus:ring-1 focus:ring-[#c19d68]"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="text"
          value={addForm.title}
          onChange={(e) => setAddForm((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Chức vụ..."
          className="w-full bg-[#0a1520] border border-white/20 rounded-md px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#c19d68] focus:ring-1 focus:ring-[#c19d68]"
        />
      </td>
      <td className="px-4 py-3 text-center text-xs text-gray-500">-</td>
      <td className="px-4 py-3 text-xs text-gray-500">-</td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={() => void handleSaveAdd()}
          disabled={isLoading}
          className="inline-flex items-center gap-1 bg-green-500/20 text-green-400 hover:bg-green-500/30 px-3 py-1.5 rounded-md font-medium text-xs transition-colors"
        >
          <Check size={14} /> Lưu
        </button>
      </td>
    </tr>
  ) : null;

  return (
    <DataTable
      data={data}
      columns={columns}
      getRowId={(row) => String(row.id)}
      title="Quản lý Dữ liệu"
      searchable
      searchPlaceholder="Tìm theo tên, chức vụ..."
      pageSize={10}
      pageSizeOptions={[10, 20, 50]}
      topRow={addRow}
      hasTopRow={isAdding}
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              router.refresh();
              setTimeout(() => setIsLoading(false), 500);
            }}
            className="flex items-center gap-2 bg-[#1a2d42] hover:bg-[#233a54] text-gray-300 text-sm px-3 sm:px-4 py-2 font-medium transition-all rounded-lg border border-white/10"
            disabled={isLoading}
            title="Tải lại dữ liệu"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Tải lại</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAdding((prev) => !prev)}
            className="flex items-center gap-2 bg-gradient-to-r from-[#c19d68] to-[#ac8d45] hover:from-[#d3b27d] hover:to-[#c19d68] text-white text-sm px-3 sm:px-4 py-2 font-bold transition-all rounded-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            disabled={isLoading}
          >
            {isAdding ? (
              <>
                <X size={16} /> Hủy
              </>
            ) : (
              <>
                <Plus size={16} /> Thêm mới
              </>
            )}
          </button>
        </>
      }
    />
  );
}
