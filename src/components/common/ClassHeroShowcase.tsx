import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Calendar,
  Clock,
} from 'lucide-react';
import { loadTimetableFromStorage, fetchTimetableFromSupabase } from '@/services/timetableExcelService';
import { INITIAL_TIMETABLE } from '@/data/mockData';
import { ScheduleSlot, Timetable } from '@/types';
import { GlassButton } from '@/components/ui/glass-button';

interface ClassHeroShowcaseProps {
  onOpenLottery?: () => void;
}

const SUBJECT_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  'Toán': { bg: 'bg-blue-50 dark:bg-blue-500/10', text: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-500 dark:bg-blue-400' },
  'Ngữ Văn': { bg: 'bg-rose-50 dark:bg-rose-500/10', text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-500 dark:bg-rose-400' },
  'Tiếng Anh': { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500 dark:bg-emerald-400' },
  'Vật Lý': { bg: 'bg-violet-50 dark:bg-violet-500/10', text: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-500 dark:bg-violet-400' },
  'Hóa Học': { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500 dark:bg-amber-400' },
  'Sinh Học': { bg: 'bg-teal-50 dark:bg-teal-500/10', text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-500 dark:bg-teal-400' },
  'Lịch Sử': { bg: 'bg-orange-50 dark:bg-orange-500/10', text: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-500 dark:bg-orange-400' },
  'Địa Lý': { bg: 'bg-cyan-50 dark:bg-cyan-500/10', text: 'text-cyan-700 dark:text-cyan-300', dot: 'bg-cyan-500 dark:bg-cyan-400' },
  'Tin Học': { bg: 'bg-sky-50 dark:bg-sky-500/10', text: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-500 dark:bg-sky-400' },
  'GDCD': { bg: 'bg-lime-50 dark:bg-lime-500/10', text: 'text-lime-700 dark:text-lime-300', dot: 'bg-lime-500 dark:bg-lime-400' },
  'Thể Dục': { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500 dark:bg-emerald-400' },
  'GDQP-AN': { bg: 'bg-yellow-50 dark:bg-yellow-500/10', text: 'text-yellow-700 dark:text-yellow-300', dot: 'bg-yellow-500 dark:bg-yellow-400' },
  'Chào cờ': { bg: 'bg-red-50 dark:bg-red-500/10', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-500 dark:bg-red-400' },
  'Sinh hoạt lớp': { bg: 'bg-purple-50 dark:bg-purple-500/10', text: 'text-purple-700 dark:text-purple-300', dot: 'bg-purple-500 dark:bg-purple-400' },
  'Tự học': { bg: 'bg-slate-100 dark:bg-slate-500/10', text: 'text-slate-600 dark:text-slate-300', dot: 'bg-slate-400' },
  'Bồi dưỡng': { bg: 'bg-indigo-50 dark:bg-indigo-500/10', text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-500 dark:bg-indigo-400' },
};

function getSubjectStyle(subject: string) {
  if (!subject) return { bg: 'bg-slate-100 dark:bg-white/[0.03]', text: 'text-slate-600 dark:text-slate-300', dot: 'bg-slate-400' };
  for (const [key, val] of Object.entries(SUBJECT_STYLES)) {
    if (subject.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return { bg: 'bg-indigo-50 dark:bg-indigo-500/10', text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-500 dark:bg-indigo-400' };
}

const DAYS_LIST = [
  { key: '2', shortLabel: 'T2', fullLabel: 'Thứ Hai' },
  { key: '3', shortLabel: 'T3', fullLabel: 'Thứ Ba' },
  { key: '4', shortLabel: 'T4', fullLabel: 'Thứ Tư' },
  { key: '5', shortLabel: 'T5', fullLabel: 'Thứ Năm' },
  { key: '6', shortLabel: 'T6', fullLabel: 'Thứ Sáu' },
  { key: '7', shortLabel: 'T7', fullLabel: 'Thứ Bảy' },
  { key: 'CN', shortLabel: 'CN', fullLabel: 'Chủ Nhật' },
];

const MORNING_PERIODS = [
  { key: '1', num: '01', session: 'morning', label: 'Tiết 1', time: '07:00 - 07:45', startMin: 420, endMin: 465 },
  { key: '2', num: '02', session: 'morning', label: 'Tiết 2', time: '07:50 - 08:35', startMin: 470, endMin: 515 },
  { key: '3', num: '03', session: 'morning', label: 'Tiết 3', time: '08:50 - 09:35', startMin: 530, endMin: 575 },
  { key: '4', num: '04', session: 'morning', label: 'Tiết 4', time: '09:40 - 10:25', startMin: 580, endMin: 625 },
];

const AFTERNOON_PERIODS = [
  { key: 'c1', num: 'C1', session: 'afternoon', label: 'Tiết 1 Chiều', time: '14:00 - 14:45', startMin: 840, endMin: 885 },
  { key: 'c2', num: 'C2', session: 'afternoon', label: 'Tiết 2 Chiều', time: '14:50 - 15:35', startMin: 890, endMin: 935 },
  { key: 'c3', num: 'C3', session: 'afternoon', label: 'Tiết 3 Chiều', time: '15:50 - 16:35', startMin: 950, endMin: 995 },
  { key: 'c4', num: 'C4', session: 'afternoon', label: 'Tiết 4 Chiều', time: '16:40 - 17:25', startMin: 1000, endMin: 1045 },
];

export const ClassHeroShowcase: React.FC<ClassHeroShowcaseProps> = () => {
  const cardRef = useRef<HTMLDivElement>(null);

  const [mouseOffsetX, setMouseOffsetX] = useState(0);
  const [mouseOffsetY, setMouseOffsetY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [timetable, setTimetable] = useState<Timetable>(() => loadTimetableFromStorage() || INITIAL_TIMETABLE);
  const [sessionFilter, setSessionFilter] = useState<'all' | 'morning' | 'afternoon'>('all');
  const [isDesktop, setIsDesktop] = useState(false);

  const now = new Date();
  const dayIndex = now.getDay();
  const todayKey = dayIndex === 0 ? 'CN' : String(dayIndex + 1);
  const currentDayInfo = DAYS_LIST.find((d) => d.key === todayKey) || DAYS_LIST[0];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  useEffect(() => {
    const data = loadTimetableFromStorage();
    if (data) setTimetable(data);
    fetchTimetableFromSupabase().then((remote) => {
      if (remote) setTimetable(remote);
    });
  }, []);

  useEffect(() => {
    const checkSize = () => setIsDesktop(window.innerWidth >= 1024);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !isDesktop) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    setMouseOffsetY(((y - centerY) / centerY) * -3);
    setMouseOffsetX(((x - centerX) / centerX) * 3);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setMouseOffsetY(0);
    setMouseOffsetX(0);
  };

  const currentRotateX = isDesktop && isHovered ? mouseOffsetY : 0;
  const currentRotateY = isDesktop && isHovered ? mouseOffsetX : 0;

  const todaySchedule: Record<string, ScheduleSlot> = timetable.schedule[todayKey] || {};
  const morningSlots = MORNING_PERIODS.filter((p) => todaySchedule[p.key]?.subject?.trim());
  const afternoonSlots = AFTERNOON_PERIODS.filter((p) => todaySchedule[p.key]?.subject?.trim());
  const hasAfternoon = afternoonSlots.length > 0;
  const totalClassesCount = morningSlots.length + afternoonSlots.length;
  const isWeekend = todayKey === 'CN' || todayKey === '7';
  const isOffDay = isWeekend || totalClassesCount === 0;

  let liveStatusText = 'Ngoài giờ học';
  let livePeriodKey: string | null = null;
  let isRecess = false;

  if (isWeekend) {
    liveStatusText = 'Nghỉ cuối tuần (Nạp năng lượng)';
  } else if (totalClassesCount === 0) {
    liveStatusText = 'Chưa có lịch học hôm nay';
  } else if (currentMinutes < 420) {
    liveStatusText = 'Sắp vào học (Tiết 1 lúc 07:00)';
  } else if (currentMinutes <= 465) {
    livePeriodKey = '1';
    liveStatusText = `Đang học: Tiết 1 (${todaySchedule['1']?.subject || 'Tiết 1'})`;
  } else if (currentMinutes < 470) {
    liveStatusText = 'Nghỉ giải lao 5 phút';
    isRecess = true;
  } else if (currentMinutes <= 515) {
    livePeriodKey = '2';
    liveStatusText = `Đang học: Tiết 2 (${todaySchedule['2']?.subject || 'Tiết 2'})`;
  } else if (currentMinutes < 530) {
    liveStatusText = 'Ra chơi sáng (15 phút)';
    isRecess = true;
  } else if (currentMinutes <= 575) {
    livePeriodKey = '3';
    liveStatusText = `Đang học: Tiết 3 (${todaySchedule['3']?.subject || 'Tiết 3'})`;
  } else if (currentMinutes < 580) {
    liveStatusText = 'Nghỉ giải lao 5 phút';
    isRecess = true;
  } else if (currentMinutes <= 625) {
    livePeriodKey = '4';
    liveStatusText = `Đang học: Tiết 4 (${todaySchedule['4']?.subject || 'Tiết 4'})`;
  } else if (currentMinutes < 840) {
    liveStatusText = hasAfternoon ? 'Nghỉ trưa (Chiều vào học 14:00)' : 'Đã kết thúc buổi học hôm nay';
    isRecess = true;
  } else if (currentMinutes <= 885) {
    livePeriodKey = 'c1';
    liveStatusText = `Đang học: Tiết 1 Chiều (${todaySchedule['c1']?.subject || 'Tiết 1'})`;
  } else if (currentMinutes < 890) {
    liveStatusText = 'Nghỉ giải lao 5 phút';
    isRecess = true;
  } else if (currentMinutes <= 935) {
    livePeriodKey = 'c2';
    liveStatusText = `Đang học: Tiết 2 Chiều (${todaySchedule['c2']?.subject || 'Tiết 2'})`;
  } else if (currentMinutes < 950) {
    liveStatusText = 'Ra chơi chiều (15 phút)';
    isRecess = true;
  } else if (currentMinutes <= 995) {
    livePeriodKey = 'c3';
    liveStatusText = `Đang học: Tiết 3 Chiều (${todaySchedule['c3']?.subject || 'Tiết 3'})`;
  } else if (currentMinutes < 1000) {
    liveStatusText = 'Nghỉ giải lao 5 phút';
    isRecess = true;
  } else if (currentMinutes <= 1045) {
    livePeriodKey = 'c4';
    liveStatusText = `Đang học: Tiết 4 Chiều (${todaySchedule['c4']?.subject || 'Tiết 4'})`;
  } else {
    liveStatusText = 'Đã kết thúc buổi học hôm nay';
  }

  const allTodayPeriods = [...MORNING_PERIODS, ...afternoonSlots];
  const displayedPeriods =
    sessionFilter === 'morning'
      ? MORNING_PERIODS
      : sessionFilter === 'afternoon'
      ? afternoonSlots
      : allTodayPeriods;

  const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const formattedTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="relative w-full h-full select-none flex items-stretch">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        className="relative w-full flex"
        style={{ perspective: 1100 }}
      >
        {/* Subtle ambient aura */}
        <div
          className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-blue-500/20 via-indigo-500/15 to-cyan-400/20 blur-2xl transition-opacity duration-500 pointer-events-none"
          style={{ opacity: isHovered ? 1 : 0.55 }}
        />

        {/* Bento Card Shell */}
        <div
          className="glass-card-element relative w-full rounded-3xl overflow-hidden transition-transform duration-200 ease-out flex flex-col justify-between"
          style={{
            transform: `rotateX(${currentRotateX}deg) rotateY(${currentRotateY}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          <div className="glass-card-sheen" />

          {/* Top Window Bar */}
          <div className="relative z-10 px-5 py-3 bg-slate-50/80 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-semibold">
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Clock className="w-3 h-3" />
                {formattedTime}
              </span>
              <span className="w-px h-3 bg-slate-300 dark:bg-white/15" />
              <span className={`inline-flex items-center gap-1.5 ${!isOffDay ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-300'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${!isOffDay ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {!isOffDay ? 'LIVE' : 'OFF'}
              </span>
            </div>
          </div>

          {/* Body Content */}
          <div className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col gap-4">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] text-blue-600 dark:text-cyan-300 uppercase tracking-widest font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Lịch học hôm nay
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {totalClassesCount > 0 ? `${totalClassesCount} tiết` : isWeekend ? 'Cuối tuần' : 'Trống'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {currentDayInfo.fullLabel}
                </h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  {formattedDate}
                </span>
              </div>

              {/* Status pill */}
              <div className="mt-2.5">
                <div
                  className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    isOffDay
                      ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-400/25'
                      : livePeriodKey
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-400/25'
                      : isRecess
                      ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-400/25'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOffDay
                        ? 'bg-amber-500'
                        : livePeriodKey
                        ? 'bg-emerald-500 animate-ping'
                        : isRecess
                        ? 'bg-sky-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span className="truncate max-w-[290px]">{liveStatusText}</span>
                </div>
              </div>
            </div>

            {/* Session Filter Tabs */}
            {!isOffDay && hasAfternoon && (
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
                  {([
                    { id: 'all', label: `Tất cả (${totalClassesCount})` },
                    { id: 'morning', label: `Sáng (${morningSlots.length})` },
                    { id: 'afternoon', label: `Chiều (${afternoonSlots.length})` },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSessionFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        sessionFilter === tab.id
                          ? 'bg-white dark:bg-blue-600 text-blue-700 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Main Timetable List or Off Day */}
            {isOffDay ? (
              <div className="flex-1 flex flex-col items-center justify-center rounded-2xl p-6 text-center space-y-3 bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.08]">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-400/30 text-blue-600 dark:text-cyan-300 flex items-center justify-center shadow-sm">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isWeekend ? 'Hôm nay nghỉ học cuối tuần' : 'Chưa có lịch học hôm nay'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                    {isWeekend
                      ? 'Nạp đầy năng lượng để sẵn sàng cho tuần học mới cùng tập thể 11A10 nhé!'
                      : 'Ban cán sự có thể xem hoặc cập nhật thời khóa biểu mới trong mục Thời khóa biểu.'}
                  </p>
                </div>
                <Link to="/thoi-khoa-bieu" className="inline-block pt-1">
                  <GlassButton
                    size="sm"
                    variant="primary"
                    contentClassName="flex items-center gap-1.5 text-xs font-semibold text-white"
                  >
                    <span>Xem thời khóa biểu</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </GlassButton>
                </Link>
              </div>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {displayedPeriods.map((p) => {
                  const slot = todaySchedule[p.key];
                  const hasSubject = Boolean(slot && slot.subject && slot.subject.trim());
                  const subjectName = hasSubject ? slot.subject : 'Tự học / Tiết trống';
                  const style = getSubjectStyle(subjectName);
                  const isLiveNow = livePeriodKey === p.key;
                  const isPast = currentMinutes > p.endMin;

                  return (
                    <div
                      key={p.key}
                      className={`flex items-center justify-between p-2.5 rounded-xl transition-all duration-200 border ${
                        isLiveNow
                          ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-400/60 dark:border-cyan-400/50 shadow-sm ring-1 ring-blue-400/30 dark:ring-cyan-400/30'
                          : hasSubject
                          ? 'bg-slate-50/80 dark:bg-white/[0.04] border-slate-200/70 dark:border-white/[0.08] hover:border-blue-300/70 dark:hover:border-white/20'
                          : 'bg-slate-50/40 dark:bg-white/[0.02] border-slate-200/40 dark:border-white/[0.04] opacity-55'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-mono text-[11px] font-bold border ${
                            isLiveNow
                              ? 'bg-blue-600 dark:bg-cyan-500 text-white border-blue-600 dark:border-cyan-400 shadow-sm'
                              : `${style.bg} ${style.text} border-slate-200/60 dark:border-white/10`
                          }`}
                        >
                          {p.num}
                        </div>

                        <div className="min-w-0 truncate">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold text-xs truncate ${hasSubject ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                              {subjectName}
                            </span>
                            {p.session === 'afternoon' && sessionFilter === 'all' && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold">
                                Chiều
                              </span>
                            )}
                            {isLiveNow && (
                              <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                Đang học
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            <span className="font-mono">{p.time}</span>
                            {hasSubject && slot.teacher && <span className="truncate">• {slot.teacher}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isPast ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Xong</span>
                          </span>
                        ) : hasSubject ? (
                          <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06]">
                            {slot.room ? slot.room.replace('Phòng ', 'P.') : 'P.204'}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Footer Link */}
            {!isOffDay && (
              <div className="pt-2 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cập nhật tự động theo giờ thực
                </span>
                <Link
                  to="/thoi-khoa-bieu"
                  className="text-xs font-semibold text-blue-600 dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
                >
                  <span>Đầy đủ</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClassHeroShowcase;
