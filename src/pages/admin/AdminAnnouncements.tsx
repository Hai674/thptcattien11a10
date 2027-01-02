import React, { useState, useEffect } from 'react';
import { Announcement } from '@/types';
import {
  loadAnnouncementsFromStorage,
  saveAnnouncementsToStorage,
  subscribeAnnouncements,
  upsertAnnouncementToSupabase,
  deleteAnnouncementFromSupabase,
} from '@/services/announcementService';
import { useAuth } from '@/hooks/useAuth';
import { GlassButton } from '@/components/ui/glass-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import {
  Bell,
  Plus,
  Trash2,
  Flame,
  X,
  FileEdit,
} from 'lucide-react';
import { toast } from 'sonner';

export const AdminAnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    loadAnnouncementsFromStorage()
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');

  useEffect(() => {
    return subscribeAnnouncements(setAnnouncements);
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setPriority('normal');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (a: Announcement) => {
    setEditingId(a.id);
    setTitle(a.title);
    setContent(a.content);
    setPriority(a.priority);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) {
      toast.error('Vui lòng nhập đầy đủ tiêu đề và nội dung');
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      if (editingId) {
        const existing = announcements.find((a) => a.id === editingId);
        if (!existing) {
          toast.error('Không tìm thấy thông báo cần sửa');
          return;
        }
        const updatedItem: Announcement = {
          ...existing,
          title: cleanTitle,
          content: cleanContent,
          priority,
          updatedAt: now,
        };
        await upsertAnnouncementToSupabase(updatedItem, false);
        setAnnouncements((prev) => {
          const next = prev.map((a) => (a.id === editingId ? updatedItem : a));
          saveAnnouncementsToStorage(next);
          return next;
        });
        toast.success('Đã cập nhật và đồng bộ thông báo');
      } else {
        const newAnn: Announcement = {
          id: `anc-${Date.now()}`,
          title: cleanTitle,
          content: cleanContent,
          priority,
          createdAt: now,
          updatedAt: now,
          authorId: user?.uid || 'admin',
          authorName: user?.displayName || 'Ban Cán Sự 11A10',
          views: 0,
        };
        await upsertAnnouncementToSupabase(newAnn, true);
        setAnnouncements((prev) => {
          const next = prev.some((a) => a.id === newAnn.id) ? prev : [newAnn, ...prev];
          saveAnnouncementsToStorage(next);
          return next;
        });
        toast.success('Đã xuất bản thông báo mới lên website lớp');
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu thông báo.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, annTitle: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa thông báo: "${annTitle}" không?`)) return;
    try {
      await deleteAnnouncementFromSupabase(id);
      const next = announcements.filter((a) => a.id !== id);
      setAnnouncements(next);
      saveAnnouncementsToStorage(next);
      toast.success('Đã xóa thông báo trên website lớp');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa thông báo.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl">
        <div className="flex items-start gap-3">
          <Bell className="w-6 h-6 text-amber-400 mt-1 shrink-0" />
          <div>
            <h1 className="text-2xl font-extrabold text-white">Quản Lý Bảng Tin &amp; Thông Báo</h1>
            <p className="text-xs text-slate-300 mt-1">
              Soạn thảo, cập nhật hoặc gỡ bỏ thông báo gửi tới tập thể 11A10
            </p>
          </div>
        </div>

        <GlassButton onClick={handleOpenCreate} size="sm" variant="primary">
          <Plus className="w-4 h-4 text-white" />
          <span>Tạo thông báo mới</span>
        </GlassButton>
      </Card>

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-400">
            Chưa có thông báo nào trên hệ thống.
          </Card>
        ) : (
          announcements.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {item.priority === 'urgent' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400">
                        <Flame className="w-3 h-3" /> Khẩn cấp
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">
                        Thường
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString('vi-VN')} • Tác giả: {item.authorName}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 line-clamp-2">{item.content}</p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <GlassButton size="sm" variant="primary" onClick={() => handleOpenEdit(item)}>
                    <FileEdit className="w-3.5 h-3.5 text-white" />
                    <span>Sửa</span>
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(item.id, item.title)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </GlassButton>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <Card className="p-6 max-w-lg w-full relative space-y-4 rounded-2xl">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-white">
              {editingId ? 'Chỉnh sửa thông báo' : 'Soạn thông báo mới'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Tiêu đề thông báo</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nhập tiêu đề thông báo..."
                  className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Mức độ ưu tiên</Label>
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="priority"
                      checked={priority === 'normal'}
                      onChange={() => setPriority('normal')}
                      className="accent-[#C2410C]"
                    />
                    Thông báo thường
                  </label>
                  <label className="flex items-center gap-2 text-xs text-red-400 cursor-pointer font-semibold">
                    <input
                      type="radio"
                      name="priority"
                      checked={priority === 'urgent'}
                      onChange={() => setPriority('urgent')}
                      className="accent-red-600"
                    />
                    Khẩn cấp
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Nội dung chi tiết</Label>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Viết nội dung thông báo cho lớp..."
                  className="w-full rounded-xl border border-white/20 bg-white/[0.06] p-3.5 text-xs text-white focus:outline-none focus:border-white/40 resize-none"
                  required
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
                  <span>{isSaving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Phát hành thông báo'}</span>
                </GlassButton>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminAnnouncementsPage;
