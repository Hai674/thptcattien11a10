import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { GlassButton } from '@/components/ui/glass-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import {
  Settings,
  Save,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { toast } from 'sonner';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/firebase/config';

export const AdminSettingsPage: React.FC = () => {
  const getSavedSettings = () => {
    try {
      const raw = localStorage.getItem('11a10_class_settings');
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  };

  const initial = getSavedSettings();

  const [className, setClassName] = useState(initial?.className || '11A10');
  const [schoolName, setSchoolName] = useState(initial?.schoolName || 'Trường THPT Cát Tiên');
  const [headTeacher, setHeadTeacher] = useState(initial?.headTeacher || 'Thầy Nguyễn Văn Dũng');
  const [schoolYear, setSchoolYear] = useState(initial?.schoolYear || '2026 - 2027');
  const [cohort, setCohort] = useState(initial?.cohort || '2025 - 2028');
  const [slogan, setSlogan] = useState(initial?.slogan || 'Học hết mình - Chơi nhiệt tình - Đoàn kết vững bước');
  const [requireApproval, setRequireApproval] = useState(initial?.requireApproval ?? true);

  React.useEffect(() => {
    if (!isFirebaseConfigured) return;
    getDoc(doc(db, 'class_settings', '11A10'))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setClassName(String(data.className || '11A10'));
          setSchoolName(String(data.schoolName || 'Trường THPT Cát Tiên'));
          setHeadTeacher(String(data.headTeacher || 'Thầy Nguyễn Văn Dũng'));
          setSchoolYear(String(data.schoolYear || '2026 - 2027'));
          setCohort(String(data.cohort || '2025 - 2028'));
          setSlogan(String(data.slogan || 'Gắn kết & Vươn xa • Tự hào 11A10'));
          setRequireApproval(Boolean(data.requireApproval));
        }
      })
      .catch((err) => {
        console.warn('Không tải được class_settings từ Firestore:', err);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const config = {
      className: className.trim(),
      schoolName: schoolName.trim(),
      headTeacher: headTeacher.trim(),
      schoolYear: schoolYear.trim(),
      cohort: cohort.trim(),
      slogan: slogan.trim(),
      requireApproval: Boolean(requireApproval),
    };
    try {
      if (!isFirebaseConfigured) {
        throw new Error('Firebase chưa được cấu hình nên cài đặt chưa thể đồng bộ lên website.');
      }
      await setDoc(doc(db, 'class_settings', '11A10'), {
        id: '11A10',
        className: config.className.slice(0, 64),
        schoolName: config.schoolName.slice(0, 120),
        headTeacher: config.headTeacher.slice(0, 120),
        schoolYear: config.schoolYear.slice(0, 32),
        cohort: config.cohort.slice(0, 32),
        slogan: config.slogan.slice(0, 200),
        requireApproval: config.requireApproval,
        updatedAt: new Date().toISOString(),
      });
      localStorage.setItem('11a10_class_settings', JSON.stringify(config));
      toast.success('Đã lưu và đồng bộ cấu hình cài đặt chung của lớp 11A10');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      toast.error(
        code === 'permission-denied'
          ? 'Tài khoản hiện tại không có quyền cập nhật cài đặt. Hãy đăng nhập bằng email quản trị.'
          : err instanceof Error
          ? err.message
          : 'Không thể lưu cài đặt lên máy chủ.'
      );
    }
  };

  return (
    <div className="max-w-3xl space-y-6 animate-in fade-in duration-300">
      <Card className="flex items-start gap-3 p-6 rounded-2xl">
        <Settings className="w-6 h-6 text-amber-400 mt-1 shrink-0" />
        <div>
          <h1 className="text-2xl font-extrabold text-white">Cài Đặt Hệ Thống Lớp Học</h1>
          <p className="text-xs text-stone-300 mt-1">
            Thiết lập tên lớp, thông tin giáo viên chủ nhiệm, niên khóa và cơ chế phê duyệt
          </p>
        </div>
      </Card>

      <Card className="rounded-2xl">
        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-stone-300">Tên lớp học</Label>
                <Input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="bg-white/[0.06] border-white/20 text-sm font-bold text-white focus:border-white/40"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-stone-300">Tên trường THPT</Label>
                <Input
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-stone-300">Giáo viên chủ nhiệm (GVCN)</Label>
                <Input
                  value={headTeacher}
                  onChange={(e) => setHeadTeacher(e.target.value)}
                  className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-stone-300">Năm học áp dụng</Label>
                <Input
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-300">Niên khóa đào tạo</Label>
              <Input
                value={cohort}
                onChange={(e) => setCohort(e.target.value)}
                className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-stone-300">Khẩu hiệu / Slogan lớp</Label>
              <Input
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                className="bg-white/[0.06] border-white/20 text-sm text-white focus:border-white/40"
              />
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/15 space-y-3">
              <h4 className="font-bold text-white">Chính sách bảo mật tài khoản</h4>
              <label className="flex items-center gap-3 text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C2410C] cursor-pointer"
                />
                <span>
                  Bắt buộc Ban cán sự duyệt (Trạng thái Pending) trước khi tài khoản mới có thể xem tài liệu nội bộ
                </span>
              </label>
            </div>

            <div className="pt-2">
              <GlassButton
                type="submit"
                size="default"
                variant="primary"
                contentClassName="flex items-center gap-2 font-semibold text-sm text-white px-6 py-2.5"
              >
                <Save className="w-4 h-4" />
                <span>Lưu thông tin cài đặt</span>
              </GlassButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettingsPage;
