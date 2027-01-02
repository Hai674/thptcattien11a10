import React, { useState, useEffect, useRef } from 'react';
import { Member } from '@/types';
import {
  loadMembersFromStorage,
  subscribeMembers,
  upsertMemberToSupabase,
  syncAllMembersToSupabase,
  deleteMemberFromSupabase,
  saveMembersToStorage,
  downloadSampleMembersExcel,
  parseMembersFromExcel,
} from '@/services/memberService';
import { useAuth } from '@/hooks/useAuth';
import { GlassButton } from '@/components/ui/glass-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  GraduationCap,
  Plus,
  Trash2,
  FileEdit,
  X,
  Search,
  Upload,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';

export const AdminMembersPage: React.FC = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>(() => loadMembersFromStorage());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Thành viên');
  const [birthDate, setBirthDate] = useState('15/01/2010');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [quote, setQuote] = useState('');

  useEffect(() => {
    return subscribeMembers(setMembers);
  }, [user?.uid]);

  const filteredMembers = members.filter((m) =>
    m.fullName.toLowerCase().includes(search.toLowerCase())
  );

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parseMembersFromExcel(file);
      if (parsed.length === 0) {
        toast.error('Tệp Excel không chứa danh sách học sinh hợp lệ.');
        return;
      }
      toast.loading('Đang đồng bộ danh sách lên máy chủ...', { id: 'members-import' });
      await syncAllMembersToSupabase(parsed, true);
      setMembers(parsed);
      saveMembersToStorage(parsed);
      toast.success(`Đã đồng bộ ${parsed.length} học sinh từ tệp Excel`, { id: 'members-import' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi nhập file Excel', {
        id: 'members-import',
      });
    }

    if (e.target) e.target.value = '';
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFullName('');
    setRole('Thành viên');
    setBirthDate('15/01/2010');
    setPhone('');
    setEmail('');
    setQuote('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: Member) => {
    setEditingId(m.id);
    setFullName(m.fullName);
    setRole(m.role);
    setBirthDate(m.birthDate || '');
    setPhone(m.phone || '');
    setEmail(m.email || '');
    setQuote(m.quote || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    if (!cleanName) {
      toast.error('Vui lòng nhập họ tên học sinh');
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        const existing = members.find((m) => m.id === editingId);
        if (!existing) {
          toast.error('Không tìm thấy học sinh cần sửa');
          return;
        }
        const updated: Member = {
          ...existing,
          fullName: cleanName,
          role,
          birthDate: birthDate.trim(),
          phone: phone.trim(),
          email: email.trim(),
          quote: quote.trim(),
        };
        await upsertMemberToSupabase(updated);
        setMembers((prev) => {
          const next = prev.some((m) => m.id === editingId)
            ? prev.map((m) => (m.id === editingId ? updated : m))
            : [...prev, updated];
          saveMembersToStorage(next);
          return next;
        });
        toast.success('Đã cập nhật và đồng bộ hồ sơ học sinh');
      } else {
        const newMember: Member = {
          id: `m-${Date.now()}`,
          fullName: cleanName,
          role,
          position: 'Học sinh',
          birthDate: birthDate.trim() || '2010',
          phone: phone.trim(),
          email: email.trim(),
          quote: quote.trim(),
          hobbies: [],
        };
        await upsertMemberToSupabase(newMember);
        setMembers((prev) => {
          const next = prev.some((m) => m.id === newMember.id)
            ? prev.map((m) => (m.id === newMember.id ? { ...m, phone: newMember.phone, email: newMember.email } : m))
            : [...prev, newMember];
          saveMembersToStorage(next);
          return next;
        });
        toast.success('Đã thêm và đồng bộ học sinh mới');
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu hồ sơ học sinh.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa học sinh "${name}" khỏi danh sách lớp không?`)) return;
    try {
      await deleteMemberFromSupabase(id);
      const next = members.filter((m) => m.id !== id);
      setMembers(next);
      saveMembersToStorage(next);
      toast.success(`Đã xóa ${name} trên máy chủ`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa học sinh.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl">
        <div className="flex items-start gap-3">
          <GraduationCap className="w-6 h-6 text-amber-400 mt-1 shrink-0" />
          <div>
            <h1 className="text-2xl font-extrabold text-white">Quản Lý Hồ Sơ Thành Viên 11A10</h1>
            <p className="text-xs text-stone-300 mt-1">
              Cập nhật danh sách, chức vụ Ban cán sự và lời nhắn (SĐT/email chỉ lưu trên thiết bị này để bảo mật)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleExcelUpload}
          />
          <GlassButton size="sm" variant="success" onClick={downloadSampleMembersExcel}>
            <Download className="w-4 h-4 text-white" />
            <span>Tải mẫu Excel</span>
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 text-white" />
            <span>Nạp Excel</span>
          </GlassButton>
          <GlassButton size="sm" variant="default" onClick={handleOpenCreate}>
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Thêm bạn mới</span>
          </GlassButton>
        </div>
      </Card>

      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input
          type="text"
          placeholder="Tìm tên học sinh..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-9 text-xs border-white/20 bg-white/[0.08] text-white placeholder:text-stone-400 focus:border-white/40"
        />
      </div>

      <Card className="overflow-hidden p-0 rounded-2xl">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs min-w-[580px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.06] text-stone-300 uppercase font-semibold">
                <th className="p-4">Họ và tên</th>
                <th className="p-4">Chức vụ lớp</th>
                <th className="p-4">Ngày sinh</th>
                <th className="p-4">Liên lạc (nội bộ)</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredMembers.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.04] transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-white text-sm">{m.fullName}</p>
                    {m.quote && <p className="text-[11px] text-stone-400 italic">"{m.quote}"</p>}
                  </td>
                  <td className="p-4">
                    <span className="font-semibold text-amber-300">{m.role}</span>
                  </td>
                  <td className="p-4 text-slate-300">{m.birthDate || '-'}</td>
                  <td className="p-4 text-slate-300">
                    <p>{m.phone || '-'}</p>
                    <p className="text-[11px] text-slate-400">{m.email || '-'}</p>
                  </td>
                  <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                    <GlassButton size="sm" variant="primary" onClick={() => handleOpenEdit(m)}>
                      <FileEdit className="w-3.5 h-3.5 text-white" />
                      <span>Sửa</span>
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(m.id, m.fullName)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </GlassButton>
                  </td>
                </tr>
              ))}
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
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-white">
              {editingId ? 'Cập nhật hồ sơ học sinh' : 'Thêm học sinh mới'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <Label className="text-slate-300">Họ và tên học sinh</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Chức vụ trong lớp</Label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-white/[0.06] p-2 text-xs text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="Lớp trưởng" className="bg-slate-900 text-white">Lớp trưởng</option>
                  <option value="Lớp phó học tập" className="bg-slate-900 text-white">Lớp phó học tập</option>
                  <option value="Lớp phó phong trào" className="bg-slate-900 text-white">Lớp phó phong trào</option>
                  <option value="Bí thư Chi đoàn" className="bg-slate-900 text-white">Bí thư Chi đoàn</option>
                  <option value="Phó Bí thư" className="bg-slate-900 text-white">Phó Bí thư</option>
                  <option value="Tổ trưởng tổ 1" className="bg-slate-900 text-white">Tổ trưởng tổ 1</option>
                  <option value="Tổ trưởng tổ 2" className="bg-slate-900 text-white">Tổ trưởng tổ 2</option>
                  <option value="Tổ trưởng tổ 3" className="bg-slate-900 text-white">Tổ trưởng tổ 3</option>
                  <option value="Tổ trưởng tổ 4" className="bg-slate-900 text-white">Tổ trưởng tổ 4</option>
                  <option value="Thành viên" className="bg-slate-900 text-white">Thành viên</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-slate-300">Ngày sinh (DD/MM/YYYY)</Label>
                  <Input
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    placeholder="15/01/2010"
                    className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-slate-300">Số điện thoại (nội bộ)</Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Địa chỉ Email (nội bộ)</Label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hocsinh@cattien.edu.vn"
                  className="bg-white/[0.06] border-white/20 text-xs rounded-xl text-white focus:border-white/40"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Châm ngôn / Lời tự sự</Label>
                <Input
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Châm ngôn yêu thích..."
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
                  <span>{isSaving ? 'Đang lưu...' : editingId ? 'Lưu hồ sơ' : 'Thêm học sinh'}</span>
                </GlassButton>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminMembersPage;
