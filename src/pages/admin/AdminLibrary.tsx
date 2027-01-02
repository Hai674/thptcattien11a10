import React, { useState } from 'react';
import { LibraryItem } from '@/types';
import {
  loadLibraryFromStorage,
  saveLibraryToStorage,
  subscribeLibraryItems,
  addLibraryItemToSupabase,
  deleteLibraryItemFromSupabase,
  triggerDocumentDownload,
  isValidLibraryUrl,
} from '@/services/libraryService';
import { useAuth } from '@/hooks/useAuth';
import { GlassButton } from '@/components/ui/glass-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  BookOpen,
  Plus,
  Trash2,
  X,
  Download,
  FileText,
  Link2,
} from 'lucide-react';
import { toast } from 'sonner';

export const AdminLibraryPage: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<LibraryItem[]>(() => loadLibraryFromStorage());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Tài liệu');
  const [subject, setSubject] = useState('Toán');
  const [description, setDescription] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  React.useEffect(() => {
    return subscribeLibraryItems(setItems);
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUrl = fileUrl.trim();
    if (!cleanName) {
      toast.error('Vui lòng nhập tên tài liệu');
      return;
    }
    if (!cleanUrl || !isValidLibraryUrl(cleanUrl)) {
      toast.error('Vui lòng nhập đường dẫn bắt đầu bằng https:// hoặc http://');
      return;
    }

    const newItem: LibraryItem = {
      id: `lib-${Date.now()}`,
      name: cleanName,
      category,
      subject,
      description: description.trim(),
      fileUrl: cleanUrl,
      storagePath: `library/${category}/${cleanName}`,
      fileType: cleanName.split('.').pop() || 'pdf',
      fileSize: 0,
      uploadedBy: user?.displayName || 'Ban Cán Sự (Admin)',
      uploadedAt: new Date().toISOString(),
      downloads: 0,
    };

    setIsSaving(true);
    try {
      await addLibraryItemToSupabase(newItem);
      setItems((prev) => {
        const next = prev.some((it) => it.id === newItem.id) ? prev : [newItem, ...prev];
        saveLibraryToStorage(next);
        return next;
      });
      toast.success(`Đã đăng "${newItem.name}" lên thư viện lớp 11A10`);
      setIsModalOpen(false);
      setName('');
      setDescription('');
      setFileUrl('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đăng tài liệu.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, fileName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa tệp "${fileName}" khỏi thư viện?`)) return;
    try {
      await deleteLibraryItemFromSupabase(id);
      const next = items.filter((it) => it.id !== id);
      setItems(next);
      saveLibraryToStorage(next);
      toast.success('Đã xóa tài liệu khỏi thư viện lớp');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa tài liệu.');
    }
  };

  const handleDownload = (it: LibraryItem) => {
    triggerDocumentDownload(it);
    toast.success(`Đang mở tài liệu: ${it.name}`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl">
        <div className="flex items-start gap-3">
          <BookOpen className="w-6 h-6 text-amber-400 mt-1 shrink-0" />
          <div>
            <h1 className="text-2xl font-extrabold text-white">Quản Lý Thư Viện Tài Liệu</h1>
            <p className="text-xs text-slate-300 mt-1">
              Đăng tải liên kết đề cương, bài tập ôn thi (Google Drive, OneDrive, PDF) để mọi thiết bị đều tải được
            </p>
          </div>
        </div>

        <GlassButton
          size="sm"
          variant="primary"
          onClick={() => {
            setName('');
            setDescription('');
            setFileUrl('');
            setIsModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4 text-white" />
          <span>Thêm tài liệu mới</span>
        </GlassButton>
      </Card>

      <Card className="overflow-hidden p-0 rounded-2xl">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs min-w-[620px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.06] text-slate-300 uppercase font-semibold">
                <th className="p-4">Tên tài liệu / Tệp</th>
                <th className="p-4">Phân loại</th>
                <th className="p-4">Môn học</th>
                <th className="p-4">Người tải lên</th>
                <th className="p-4">Ngày đăng</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-300" />
                    Chưa có tài liệu nào trong kho. Bấm "Thêm tài liệu mới" để đăng đề cương cho lớp.
                  </td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id} className="hover:bg-white/[0.04] transition-colors">
                    <td className="p-4 font-bold text-white max-w-xs truncate">
                      {it.name}
                      {it.description && (
                        <p className="text-[11px] text-slate-400 font-normal truncate">{it.description}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-amber-300">{it.category}</span>
                    </td>
                    <td className="p-4 text-slate-300 font-medium">{it.subject || 'Chung'}</td>
                    <td className="p-4 text-slate-400">{it.uploadedBy}</td>
                    <td className="p-4 text-slate-400 font-sans">
                      {it.uploadedAt ? new Date(it.uploadedAt).toLocaleDateString('vi-VN') : '-'}
                    </td>
                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      <GlassButton
                        size="sm"
                        variant="success"
                        onClick={() => handleDownload(it)}
                        title="Mở tài liệu"
                      >
                        <Download className="w-3.5 h-3.5 text-white" />
                        <span>Tải về</span>
                      </GlassButton>
                      <GlassButton
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(it.id, it.name)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </GlassButton>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <Card className="p-6 max-w-md w-full relative space-y-4 rounded-2xl">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Link2 className="w-5 h-5 text-amber-400" /> Thêm tài liệu học tập
            </h3>

            <form onSubmit={handleUpload} className="space-y-3.5">
              <div className="space-y-1">
                <Label className="text-slate-300">Tên tài liệu / Tiêu đề</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Đề cương Toán HK2 2026"
                  className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Đường dẫn chia sẻ (https://...)</Label>
                <Input
                  type="url"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                  required
                />
                <p className="text-[11px] text-stone-400">
                  Dùng link Google Drive, OneDrive hoặc file PDF công khai để mọi thiết bị đều mở được.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-slate-300">Thể loại</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-white/[0.06] p-2 text-xs text-white focus:border-white/40 focus:outline-none"
                  >
                    <option value="Tài liệu" className="bg-slate-900 text-white">Tài liệu</option>
                    <option value="Đề thi" className="bg-slate-900 text-white">Đề thi</option>
                    <option value="Đề cương" className="bg-slate-900 text-white">Đề cương</option>
                    <option value="Bài giảng" className="bg-slate-900 text-white">Bài giảng</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-slate-300">Môn học</Label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-white/20 bg-white/[0.06] p-2 text-xs text-white focus:border-white/40 focus:outline-none"
                  >
                    <option value="Toán" className="bg-slate-900 text-white">Toán</option>
                    <option value="Ngữ Văn" className="bg-slate-900 text-white">Ngữ Văn</option>
                    <option value="Tiếng Anh" className="bg-slate-900 text-white">Tiếng Anh</option>
                    <option value="Vật Lý" className="bg-slate-900 text-white">Vật Lý</option>
                    <option value="Hóa Học" className="bg-slate-900 text-white">Hóa Học</option>
                    <option value="Sinh Học" className="bg-slate-900 text-white">Sinh Học</option>
                    <option value="Lịch Sử" className="bg-slate-900 text-white">Lịch Sử</option>
                    <option value="Địa Lý" className="bg-slate-900 text-white">Địa Lý</option>
                    <option value="Tin Học" className="bg-slate-900 text-white">Tin Học</option>
                    <option value="GDQP-AN" className="bg-slate-900 text-white">GDQP-AN</option>
                    <option value="Khác" className="bg-slate-900 text-white">Khác</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Mô tả tóm tắt</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả nội dung tài liệu..."
                  className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <GlassButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSaving}
                >
                  <span>Hủy</span>
                </GlassButton>
                <GlassButton type="submit" size="sm" variant="primary" disabled={isSaving}>
                  <span>{isSaving ? 'Đang lưu...' : 'Đăng tải tài liệu'}</span>
                </GlassButton>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminLibraryPage;
