"use client";

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Edit2, Trash2, Image as ImageIcon, Loader2, X, Calendar, RefreshCw } from 'lucide-react';
import type { AvatarTemplate } from '@dxmd/db/schema';
import { DataTable, type DataTableColumnDef } from '@dxmd/ui/data-table';
import { FallbackImage } from '@dxmd/ui/fallback-image';
import { DEFAULT_PROJECT_IMAGE, formatDateVi, getErrorMessage } from '@dxmd/shared/utils';
import { createAvatarTemplate, updateAvatarTemplate, deleteAvatarTemplate, uploadToWordPress } from './actions';

export default function AvatarAdminClient({ initialTemplates }: { initialTemplates: AvatarTemplate[] }) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [formData, setFormData] = useState({
    slug: '',
    title: '',
    content: '',
    image_url: '',
    start_date: '',
    end_date: '',
  });

  const handleOpenModal = useCallback((template: AvatarTemplate | null = null) => {
    if (template) {
      setEditingId(template.id);
      setFormData({
        slug: template.slug,
        title: template.title,
        content: template.content || '',
        image_url: template.image_url || '',
        start_date: template.start_date ? new Date(template.start_date).toISOString().slice(0, 16) : '',
        end_date: template.end_date ? new Date(template.end_date).toISOString().slice(0, 16) : '',
      });
    } else {
      setEditingId(null);
      setFormData({ slug: '', title: '', content: '', image_url: '', start_date: '', end_date: '' });
    }
    setIsModalOpen(true);
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const result = await uploadToWordPress(form);
      if (result.error) {
        alert("Lỗi tải ảnh: " + result.error);
        return;
      }
      if (result.url) setFormData((prev) => ({ ...prev, image_url: result.url! }));
      alert("Tải ảnh thành công!");
    } catch (error: unknown) {
      alert("Lỗi tải ảnh: " + getErrorMessage(error));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateAvatarTemplate(editingId, formData);
        alert("Cập nhật thành công!");
      } else {
        await createAvatarTemplate(formData);
        alert("Thêm mới thành công!");
      }
      setIsModalOpen(false);
      router.refresh();
    } catch (error: unknown) {
      alert("Lỗi: " + getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = useCallback(
    async (id: number) => {
      if (!confirm("Bạn có chắc chắn muốn xóa chiến dịch này?")) return;
      try {
        await deleteAvatarTemplate(id);
        router.refresh();
        alert("Xóa thành công!");
      } catch (error: unknown) {
        alert("Lỗi xóa: " + getErrorMessage(error));
      }
    },
    [router]
  );

  const columns = useMemo<DataTableColumnDef<AvatarTemplate>[]>(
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
        accessorKey: 'image_url',
        header: 'Ảnh (Frame)',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: {
          headerClassName: 'text-center',
          cellClassName: 'text-center',
        },
        cell: ({ row }) => {
          const t = row.original;
          return t.image_url ? (
            <a
              href={t.image_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-lg overflow-hidden bg-[#13263a] border border-white/15 hover:border-[#c19d68] transition-colors p-0.5"
              title="Xem ảnh gốc"
            >
              <FallbackImage
                src={t.image_url}
                fallbackSrcs={[DEFAULT_PROJECT_IMAGE]}
                alt={t.title}
                loading="lazy"
                className="w-12 h-12 object-contain rounded-md"
              />
            </a>
          ) : (
            <span className="text-gray-500 text-xs italic">Trống</span>
          );
        },
      },
      {
        accessorKey: 'title',
        header: 'Chiến dịch (Title)',
        meta: { cellClassName: 'font-medium text-white' },
      },
      {
        accessorKey: 'slug',
        header: 'Đường dẫn (Slug)',
        cell: ({ row }) => (
          <a
            href={`/avatar/${row.original.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#c19d68] hover:underline"
          >
            /avatar/{row.original.slug}
          </a>
        ),
      },
      {
        id: 'schedule',
        header: 'Thời gian',
        accessorFn: (row) => (row.start_date ? new Date(row.start_date).getTime() : 0),
        meta: { cellClassName: 'text-xs text-gray-400 whitespace-nowrap' },
        cell: ({ row }) => {
          const t = row.original;
          if (!t.start_date && !t.end_date) return 'Luôn mở';
          return `${formatDateVi(t.start_date, { fallback: '...' })} - ${formatDateVi(t.end_date, { fallback: '...' })}`;
        },
      },
      {
        id: 'actions',
        header: 'Thao tác',
        enableSorting: false,
        enableGlobalFilter: false,
        meta: { headerClassName: 'text-right' },
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleOpenModal(row.original)}
              className="p-1.5 bg-blue-500/15 text-blue-400 hover:bg-blue-500/30 rounded-md transition-colors"
              title="Sửa"
            >
              <Edit2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => void handleDelete(row.original.id)}
              className="p-1.5 bg-red-500/15 text-red-400 hover:bg-red-500/30 rounded-md transition-colors"
              title="Xóa"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ),
      },
    ],
    [handleOpenModal, handleDelete]
  );

  return (
    <div className="relative z-10 w-full">
      <DataTable
        data={initialTemplates}
        columns={columns}
        getRowId={(row) => String(row.id)}
        title="Quản lý Mẫu Avatar"
        searchable
        searchPlaceholder="Tìm chiến dịch, slug..."
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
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
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-gradient-to-r from-[#c19d68] to-[#ac8d45] hover:from-[#d3b27d] hover:to-[#c19d68] text-white text-sm px-3 sm:px-4 py-2 font-bold transition-all rounded-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus size={16} /> Thêm mới
            </button>
          </>
        }
      />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0e1e2e] border border-white/10 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h2 className="text-xl font-bold text-white">{editingId ? 'Cập nhật chiến dịch' : 'Thêm chiến dịch mới'}</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form id="avatarForm" onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-medium text-gray-300">Tên chiến dịch (Title) *</label>
                    <input required type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full bg-[#162a40] border border-white/10 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#c19d68]/50" placeholder="VD: Symlife 2026" />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-medium text-gray-300">Đường dẫn (Slug) *</label>
                    <input required type="text" value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: e.target.value })} className="w-full bg-[#162a40] border border-white/10 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#c19d68]/50" placeholder="VD: symlife" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Nội dung / Mô tả</label>
                  <textarea rows={4} value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="w-full bg-[#162a40] border border-white/10 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#c19d68]/50" placeholder="Mô tả chiến dịch..."></textarea>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300 flex items-center gap-1"><Calendar size={14} /> Bắt đầu</label>
                    <input type="datetime-local" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} className="w-full bg-[#162a40] border border-white/10 text-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#c19d68]/50" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300 flex items-center gap-1"><Calendar size={14} /> Kết thúc</label>
                    <input type="datetime-local" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} className="w-full bg-[#162a40] border border-white/10 text-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#c19d68]/50" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Ảnh Frame (Khung nền)</label>
                  <div className="flex items-center gap-4">
                    {formData.image_url && (
                      <FallbackImage src={formData.image_url} fallbackSrcs={[DEFAULT_PROJECT_IMAGE]} alt="Preview" className="w-20 h-20 object-cover rounded-lg border border-white/20" />
                    )}
                    <label className="flex-1 cursor-pointer">
                      <div className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center hover:bg-white/5 hover:border-white/40 transition-colors">
                        {uploadingImage ? (
                          <div className="flex flex-col items-center text-[#c19d68]">
                            <Loader2 className="animate-spin mb-2" size={24} />
                            <span className="text-sm">Đang tải lên WP...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center text-gray-400">
                            <ImageIcon className="mb-2" size={24} />
                            <span className="text-sm">Click để chọn ảnh tải lên WordPress</span>
                          </div>
                        )}
                      </div>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploadingImage} />
                    </label>
                  </div>
                  <input type="text" value={formData.image_url} readOnly className="w-full mt-2 bg-transparent border-none text-xs text-gray-500 focus:outline-none" placeholder="Link ảnh WP sẽ xuất hiện ở đây..." />
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-white/10 bg-white/5 flex justify-end gap-3">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-lg font-medium text-gray-300 hover:text-white hover:bg-white/10 transition-colors">
                Hủy
              </button>
              <button type="submit" form="avatarForm" disabled={isSubmitting || uploadingImage} className="px-5 py-2.5 bg-[#c19d68] hover:bg-[#d4b079] text-white rounded-lg font-bold transition-colors disabled:opacity-50 flex items-center gap-2 shadow-lg">
                {isSubmitting && <Loader2 className="animate-spin" size={16} />}
                {editingId ? 'Lưu thay đổi' : 'Tạo mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
