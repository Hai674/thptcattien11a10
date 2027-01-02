import React, { useState, useEffect } from 'react';
import { Timetable, ScheduleSlot } from '@/types';
import { TimetableGrid } from '@/components/timetable/TimetableGrid';
import { TimetableUploadModal } from '@/components/timetable/TimetableUploadModal';
import { GlassButton } from '@/components/ui/glass-button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Printer,
  Download,
  RotateCcw,
  FileSpreadsheet,
  X,
  Check,
  Pencil,
} from 'lucide-react';
import {
  processMultipleTimetableFiles,
  downloadSampleTimetableExcel,
  saveTimetableToStorage,
  loadTimetableFromStorage,
  subscribeTimetable,
  saveTimetableToSupabase,
  countTimetableSlots,
  clearSessionFromTimetable,
  clearTimetableSourceFiles,
  EMPTY_TIMETABLE,
} from '@/services/timetableExcelService';
import { INITIAL_TIMETABLE } from '@/data/mockData';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

export const TimetablePage: React.FC = () => {
  const { user } = useAuth();
  const canManageTimetable = user?.role === 'admin';
  const [timetable, setTimetable] = useState<Timetable>(() => {
    const saved = loadTimetableFromStorage();
    return saved || INITIAL_TIMETABLE;
  });

  const [isEditable, setIsEditable] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const isEditableRef = React.useRef(false);
  isEditableRef.current = isEditable;

  useEffect(() => {
    return subscribeTimetable((remote) => {
      if (!isEditableRef.current) setTimetable(remote);
    });
  }, []);

  /**
   * Xử lý nạp file (hỗ trợ 1 file, 2 file cùng lúc hoặc nạp riêng từng buổi)
   */
  const handleUploadFiles = async (
    files: FileList | File[],
    forceSession: 'Sáng' | 'Chiều' | 'Cả ngày' | 'auto' = 'auto'
  ) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    try {
      const sessionLabel =
        forceSession === 'Sáng'
          ? 'Buổi Sáng'
          : forceSession === 'Chiều'
          ? 'Buổi Chiều'
          : 'Tự động';

      toast.loading(`Đang phân tích và trích xuất lịch lớp 11A10 (${sessionLabel})...`, {
        id: 'import-tkb',
      });

      const result = await processMultipleTimetableFiles(fileArray, {
        targetClass: '11A10',
        forceSession,
        existingTimetable: timetable,
      });

      await saveTimetableToSupabase(result.timetable);
      setTimetable(result.timetable);

      const stats = countTimetableSlots(result.timetable.schedule);
      toast.success(
        `Đã đồng bộ TKB lớp 11A10 lên website! (${stats.morning} tiết Sáng, ${stats.afternoon} tiết Chiều)`,
        { id: 'import-tkb', duration: 4500 }
      );
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Không thể đọc tệp Excel. Vui lòng kiểm tra lại định dạng tệp.', {
        id: 'import-tkb',
        duration: 6000,
      });
    }
  };

  const handleSave = async () => {
    try {
      await saveTimetableToSupabase(timetable);
      toast.success('Đã đồng bộ và xuất bản thời khóa biểu lên website lớp');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xuất bản thời khóa biểu.');
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Bạn có chắc chắn muốn làm trống toàn bộ thời khóa biểu để nạp hoặc nhập lại từ đầu?')) {
      const emptyNow = { ...EMPTY_TIMETABLE, updatedAt: new Date().toISOString() };
      try {
        await saveTimetableToSupabase(emptyNow);
        setTimetable(emptyNow);
        toast.success('Đã làm trống và đồng bộ thời khóa biểu');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
      }
    }
  };

  const handleClearSourceFile = async () => {
    const updated = clearTimetableSourceFiles(timetable);
    try {
      await saveTimetableToSupabase(updated);
      setTimetable(updated);
      toast.success('Đã gỡ bỏ nguồn tệp tin');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
    }
  };

  const handleClearSession = async (session: 'morning' | 'afternoon') => {
    const label = session === 'morning' ? 'Buổi Sáng' : 'Buổi Chiều';
    if (window.confirm(`Bạn có chắc chắn muốn xóa toàn bộ các tiết học ${label}?`)) {
      const updated = clearSessionFromTimetable(timetable, session);
      try {
        await saveTimetableToSupabase(updated);
        setTimetable(updated);
        toast.success(`Đã đồng bộ lịch học ${label}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Không thể đồng bộ thời khóa biểu.');
      }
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
        schedule: newSchedule,
      };
      saveTimetableToStorage(updated);
      return updated;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const stats = countTimetableSlots(timetable.schedule);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-20">
      {/* Page Header */}
      <Card className="rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-stone-900 dark:text-white">
            Thời Khóa Biểu Lớp 11A10
          </h1>

          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 flex items-center gap-2">
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Năm học 2026-2027, THPT Cát Tiên. Đọc trực tiếp từ file TKB Sáng và Chiều.</span>
          </p>
        </div>

        {/* Action Tools */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canManageTimetable && (
            <GlassButton
              size="sm"
              variant="primary"
              onClick={() => setIsUploadModalOpen(true)}
              title="Cập nhật Thời khóa biểu từ Excel (Sáng / Chiều / Gộp 2 file)"
              contentClassName="flex items-center gap-1.5 px-3.5 py-1.5 text-xs text-white font-semibold"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-200" />
              <span>Nạp TKB Excel</span>
            </GlassButton>
          )}

          <GlassButton
            size="sm"
            variant="success"
            onClick={downloadSampleTimetableExcel}
            title="Tải tệp Excel mẫu để điền rồi nạp vào web"
            contentClassName="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white"
          >
            <Download className="w-3.5 h-3.5 text-white" />
            <span>Tải file mẫu</span>
          </GlassButton>

          {canManageTimetable && (
            <>
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => setIsEditable(!isEditable)}
                contentClassName="flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                {isEditable ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                <span>{isEditable ? 'Xong sửa' : 'Sửa trực tiếp'}</span>
              </GlassButton>
              {isEditable && (
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={handleSave}
                  contentClassName="px-3 py-1.5 text-xs text-white"
                >
                  <span>Lưu &amp; Xuất bản</span>
                </GlassButton>
              )}
            </>
          )}

          {canManageTimetable && (
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={handleClearAll}
              title="Làm trống toàn bộ để tự nhập"
              contentClassName="p-2 text-stone-700 dark:text-stone-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </GlassButton>
          )}

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handlePrint}
            title="In thời khóa biểu"
            contentClassName="p-2 text-stone-700 dark:text-stone-200"
          >
            <Printer className="w-3.5 h-3.5" />
          </GlassButton>
          {!canManageTimetable && (
            <p className="w-full text-right text-[11px] text-stone-500 dark:text-stone-400">
              Chỉ quản trị viên mới có thể cập nhật thời khóa biểu dùng chung.
            </p>
          )}
        </div>
      </Card>

      {/* Thanh tóm tắt */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 rounded-2xl bg-white dark:bg-[#1A1614] border border-[#E7E0D6] dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-sans text-stone-600 dark:text-stone-300">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span className="font-semibold text-stone-900 dark:text-white">Lớp 11A10</span>
          </div>

          <span className="text-stone-300 dark:text-white/20 hidden sm:inline">•</span>

          <div className="flex items-center gap-2">
            <span>Sáng: <strong className="text-stone-900 dark:text-white">{stats.morning}</strong> tiết</span>
            <span className="text-stone-300 dark:text-white/20">|</span>
            <span>Chiều: <strong className="text-stone-900 dark:text-white">{stats.afternoon}</strong> tiết</span>
            <span className="text-stone-300 dark:text-white/20">|</span>
            <span>Tổng: <strong className="text-[#C2410C] dark:text-amber-300">{stats.total}</strong> tiết</span>
          </div>

          {timetable.fileName && (
            <>
              <span className="text-stone-300 dark:text-white/20 hidden md:inline">•</span>
              <div className="hidden md:flex items-center gap-1.5 text-stone-500 dark:text-stone-400 truncate max-w-sm">
                <FileSpreadsheet className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">{timetable.fileName}</span>
                {canManageTimetable && <button
                  type="button"
                  onClick={handleClearSourceFile}
                  className="text-stone-500 hover:text-red-500 p-0.5 rounded transition-colors cursor-pointer"
                  title="Gỡ nguồn tệp tin"
                >
                  <X className="w-2.5 h-2.5" />
                </button>}
              </div>
            </>
          )}
        </div>

        {canManageTimetable && (
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-amber-300 hover:underline transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{stats.total > 0 ? 'Đổi / Nạp lại Excel' : 'Nạp file Excel'}</span>
          </button>
        )}
      </div>

      {/* Bảng Thời khóa biểu chính */}
      <TimetableGrid
        timetable={timetable}
        onUpdateSlot={handleUpdateSlot}
        isEditable={canManageTimetable && isEditable}
      />

      {/* Modal nạp file Excel cao cấp */}
      {canManageTimetable && (
        <TimetableUploadModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          timetable={timetable}
          onUploadFiles={handleUploadFiles}
          onClearSession={handleClearSession}
          onClearSourceFile={handleClearSourceFile}
          onClearAll={handleClearAll}
          onDownloadSample={downloadSampleTimetableExcel}
        />
      )}
    </div>
  );
};

export default TimetablePage;
