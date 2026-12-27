import React, { useState, useRef } from 'react';
import { INITIAL_TIMETABLE } from '@/data/mockData';
import { Timetable, ScheduleSlot } from '@/types';
import { TimetableGrid } from '@/components/timetable/TimetableGrid';
import {
  loadTimetableFromStorage,
  saveTimetableToStorage,
  fetchTimetableFromSupabase,
  saveTimetableToSupabase,
  processMultipleTimetableFiles,
  parseTimetableFromExcel,
  downloadSampleTimetableExcel,
  countTimetableSlots,
  clearSessionFromTimetable,
  clearTimetableSourceFiles,
  EMPTY_TIMETABLE,
} from '@/services/timetableExcelService';
import { GlassButton } from '@/components/ui/glass-button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Upload,
  CheckCircle2,
  FileSpreadsheet,
  Save,
  Download,
  Sun,
  Sunset,
  Sparkles,
  Layers,
  RotateCcw,
  Trash2,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export const AdminTimetablePage: React.FC = () => {
  const autoFileInputRef = useRef<HTMLInputElement>(null);
  const morningFileInputRef = useRef<HTMLInputElement>(null);
  const afternoonFileInputRef = useRef<HTMLInputElement>(null);

  const [timetable, setTimetable] = useState<Timetable>(() => {
    return loadTimetableFromStorage() || INITIAL_TIMETABLE;
  });

  const [targetClass, setTargetClass] = useState('11A10');

  React.useEffect(() => {
    const localTimetable = loadTimetableFromStorage();
    fetchTimetableFromSupabase().then((remote) => {
      if (!remote) {
        if (localTimetable && countTimetableSlots(localTimetable.schedule).total > 0) {
          toast.warning('Chưa tải được TKB dùng chung. Nếu bản đang thấy đúng, nhấn “Lưu & Xuất bản” để đồng bộ.');
        }
        return;
      }
      const localTime = localTimetable
        ? new Date(String(localTimetable.updatedAt)).getTime()
        : 0;
      const remoteTime = new Date(String(remote.updatedAt)).getTime();
      if (localTimetable && localTime > remoteTime) {
        setTimetable(localTimetable);
        toast.warning('Bản TKB trên thiết bị này mới hơn bản website. Nhấn “Lưu & Xuất bản” để đồng bộ.');
        return;
      }
      setTimetable(remote);
    });
  }, []);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    message: string;
    morningSlots: number;
    afternoonSlots: number;
    sheetName?: string;
  } | null>(() => {
    const stats = countTimetableSlots(timetable.schedule);
    return {
      message: `Đang áp dụng TKB lớp 11A10`,
      morningSlots: stats.morning,
      afternoonSlots: stats.afternoon,
    };
  });

  const handleMultipleFiles = async (
    files: FileList | File[],
    forceSession?: 'Sáng' | 'Chiều' | 'Cả ngày' | 'auto'
  ) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    try {
      toast.loading('Đang phân tích tệp Excel và tìm lớp ' + targetClass + '...', { id: 'excel-import' });

      const result = await processMultipleTimetableFiles(fileArray, {
        targetClass,
        forceSession: forceSession || 'auto',
        existingTimetable: timetable,
      });

      await saveTimetableToSupabase(result.timetable);
      setTimetable(result.timetable);

      const stats = countTimetableSlots(result.timetable.schedule);
      setUploadStatus({
        message: `Đã nạp thành công từ ${result.fileName}`,
        morningSlots: stats.morning,
        afternoonSlots: stats.afternoon,
        sheetName: result.sheetUsed,
      });

      toast.success(
        `Đã nạp TKB lớp ${targetClass}: ${stats.morning} tiết Sáng, ${stats.afternoon} tiết Chiều!`,
        { id: 'excel-import', duration: 4500 }
      );
    } catch (err: any) {
      toast.error(err.message || 'Lỗi đọc tệp Excel. Vui lòng kiểm tra định dạng.', {
        id: 'excel-import',
        duration: 6000,
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleMultipleFiles(e.dataTransfer.files);
    }
  };

  const handleUpdateSlot = (day: string, period: string, slot: ScheduleSlot | null) => {
    setTimetable((prev) => {
      const newSchedule = { ...prev.schedule };
      if (!newSchedule[day]) newSchedule[day] = {};

      if (slot) {
        newSchedule[day][period] = slot;
      } else {
        delete newSchedule[day][period];
      }

      const updated = {
        ...prev,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Ban Cán Sự 11A10',
        schedule: newSchedule,
      };
      saveTimetableToStorage(updated);
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      await saveTimetableToSupabase(timetable);
      toast.success('Đã đồng bộ và xuất bản Thời khóa biểu lên website lớp');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xuất bản thời khóa biểu.');
    }
  };

  const handleClearSession = async (session: 'morning' | 'afternoon') => {
    const sessionName = session === 'morning' ? 'Buổi Sáng' : 'Buổi Chiều';
    if (window.confirm(`Bạn có chắc muốn xóa toàn bộ lịch học ${sessionName}?`)) {
      const updated = clearSessionFromTimetable(timetable, session);
      try {
        await saveTimetableToSupabase(updated);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
        return;
      }
      setTimetable(updated);
      const stats = countTimetableSlots(updated.schedule);
      setUploadStatus({
        message: `Đã làm trống ${sessionName}`,
        morningSlots: stats.morning,
        afternoonSlots: stats.afternoon,
      });
      toast.success(`Đã làm trống lịch học ${sessionName}`);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Bạn có chắc muốn làm trống toàn bộ Thời khóa biểu cả sáng và chiều?')) {
      try {
        await saveTimetableToSupabase(EMPTY_TIMETABLE);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
        return;
      }
      setTimetable(EMPTY_TIMETABLE);
      setUploadStatus(null);
      toast.success('Đã xóa toàn bộ thời khóa biểu');
    }
  };

  const handleClearSourceFile = async () => {
    const updated = clearTimetableSourceFiles(timetable);
    try {
      await saveTimetableToSupabase(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
      return;
    }
    setTimetable(updated);
    setUploadStatus(null);
    toast.success('Đã gỡ bỏ nguồn tệp tin');
  };

  const currentStats = countTimetableSlots(timetable.schedule);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Tiêu đề trang */}
      <Card className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-indigo-500/20 to-blue-500/20 text-indigo-300 rounded-2xl border border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
            <Calendar className="w-8 h-8 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-white tracking-tight">Quản Lý Thời Khóa Biểu</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-sans font-bold bg-white/10 border border-white/20 text-white">
                Lớp {targetClass}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Tự động đọc file TKB toàn trường của THPT Cát Tiên • Hỗ trợ file riêng Sáng / Chiều hoặc gộp chung
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          <GlassButton size="sm" variant="success" onClick={downloadSampleTimetableExcel}>
            <Download className="w-4 h-4 text-white" />
            <span>Tải file mẫu Excel</span>
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={handleSave}>
            <Save className="w-4 h-4 text-white" />
            <span>Lưu & Xuất bản TKB</span>
          </GlassButton>
        </div>
      </Card>

      {/* Khu vực Tải lên File Excel thông minh */}
      <Card
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`p-6 sm:p-8 rounded-3xl border-2 border-dashed transition-all duration-300 relative overflow-hidden ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/30 scale-[1.01]'
            : 'border-white/15 bg-white/[0.02] hover:border-white/25'
        }`}
      >
        <div className="max-w-2xl mx-auto text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.05] border border-white/10 text-slate-300 mx-auto flex items-center justify-center shadow-lg">
            <FileSpreadsheet className="w-8 h-8 text-cyan-400" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Tải lên file Excel Thời khóa biểu toàn trường hoặc file riêng lớp
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-xl mx-auto leading-relaxed">
              Kéo thả <strong>1 hoặc cả 2 file (TKB Sáng & Chiều)</strong> vào đây. Hệ thống tự động quét toàn bộ danh sách lớp trường THPT Cát Tiên, trích xuất chính xác thời khóa biểu lớp <strong>{targetClass}</strong> và ghép lại hoàn chỉnh.
            </p>
          </div>

          {/* Ô cấu hình lớp mục tiêu */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300">
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>Mục tiêu trích xuất:</span>
            <input
              type="text"
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value.trim().toUpperCase() || '11A10')}
              className="w-20 px-2 py-0.5 rounded bg-black/40 border border-cyan-400/30 text-cyan-300 font-sans font-bold text-center focus:outline-none focus:border-cyan-400"
              placeholder="11A10"
              title="Nhập tên lớp cần tìm trong file Excel toàn trường"
            />
          </div>

          {/* Các nút bấm tải lên linh hoạt */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {/* Input file tự động gộp (cho phép chọn nhiều file cùng lúc) */}
            <input
              ref={autoFileInputRef}
              type="file"
              accept=".xlsx,.xls"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleMultipleFiles(e.target.files, 'auto');
                if (e.target) e.target.value = '';
              }}
            />
            <GlassButton
              size="default"
              variant="primary"
              onClick={() => autoFileInputRef.current?.click()}
              className="shadow-lg shadow-blue-500/25"
            >
              <Upload className="w-4 h-4 text-white" />
              <span>Tải file TKB (Tự động gộp Sáng + Chiều)</span>
            </GlassButton>

            {/* Input file riêng cho Sáng */}
            <input
              ref={morningFileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleMultipleFiles([e.target.files[0]], 'Sáng');
                if (e.target) e.target.value = '';
              }}
            />
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => morningFileInputRef.current?.click()}
              className="border-white/10 hover:border-white/20 text-slate-200"
            >
              <Sun className="w-3.5 h-3.5 text-slate-300" />
              <span>Chỉ cập nhật TKB Sáng</span>
            </GlassButton>

            {/* Input file riêng cho Chiều */}
            <input
              ref={afternoonFileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleMultipleFiles([e.target.files[0]], 'Chiều');
                if (e.target) e.target.value = '';
              }}
            />
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => afternoonFileInputRef.current?.click()}
              className="border-white/10 hover:border-white/20 text-slate-200"
            >
              <Sunset className="w-3.5 h-3.5 text-slate-300" />
              <span>Chỉ cập nhật TKB Chiều</span>
            </GlassButton>
          </div>

          {/* Trạng thái hiện tại của TKB - Tinh gọn, thanh lịch, không nền màu đằng sau chữ */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-3 sm:gap-6 px-4 py-2 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 font-sans">
            <div className="flex items-center gap-2">
              <Sun className="w-3.5 h-3.5 text-slate-400" />
              <span>Sáng: <strong className="text-white font-semibold">{currentStats.morning}</strong> tiết</span>
              {currentStats.morning > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearSession('morning')}
                  className="text-slate-500 hover:text-red-400 transition-colors p-0.5 rounded cursor-pointer"
                  title="Xóa lịch học buổi sáng"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="text-white/20 hidden sm:inline">|</span>

            <div className="flex items-center gap-2">
              <Sunset className="w-3.5 h-3.5 text-slate-400" />
              <span>Chiều: <strong className="text-white font-semibold">{currentStats.afternoon}</strong> tiết</span>
              {currentStats.afternoon > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearSession('afternoon')}
                  className="text-slate-500 hover:text-red-400 transition-colors p-0.5 rounded cursor-pointer"
                  title="Xóa lịch học buổi chiều"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="text-white/20 hidden sm:inline">|</span>

            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Tổng: <strong className="text-white font-semibold">{currentStats.total}</strong> tiết / tuần</span>
            </div>

            <span className="text-white/20 hidden sm:inline">|</span>

            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs text-slate-400 hover:text-red-300 underline decoration-slate-600 cursor-pointer"
            >
              Làm trống toàn bộ TKB
            </button>
          </div>

          {/* Nguồn tệp hiện tại - chỉ hiển thị khi có file và cho phép xóa/bỏ tệp bất kỳ lúc nào */}
          {timetable.fileName ? (
            <div className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-400 font-sans max-w-xl mx-auto w-full">
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                Nguồn tệp: <span className="text-slate-200 font-medium">{timetable.fileName}</span>
              </span>
              <button
                type="button"
                onClick={handleClearSourceFile}
                className="text-slate-400 hover:text-red-400 transition-colors p-1 rounded hover:bg-white/10 shrink-0 ml-1 inline-flex items-center gap-1 text-[10px] cursor-pointer"
                title="Xóa thông tin nguồn tệp tin"
              >
                <X className="w-3 h-3" />
                <span>Bỏ tệp</span>
              </button>
            </div>
          ) : null}

          {uploadStatus && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-slate-300 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
              <span>{uploadStatus.message}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Xem trước và chỉnh sửa TKB */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Chỉnh sửa trực tiếp hoặc xem trước Thời khóa biểu lớp {targetClass}:</span>
          </h3>
          <span className="text-xs text-slate-400">
            Cập nhật: {new Date(timetable.updatedAt).toLocaleDateString('vi-VN')}
          </span>
        </div>

        <TimetableGrid
          timetable={timetable}
          onUpdateSlot={handleUpdateSlot}
          isEditable={true}
        />
      </div>
    </div>
  );
};

export default AdminTimetablePage;
