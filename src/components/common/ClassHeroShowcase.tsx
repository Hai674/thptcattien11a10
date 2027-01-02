import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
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

const SUBJECT_STYLES: Record<string, { bg: string; text: string }> = {
  'Toán': { bg: 'bg-red-50 dark:bg-red-500/12', text: 'text-red-700 dark:text-rose-300' },
  'Ngữ Văn': { bg: 'bg-rose-50 dark:bg-rose-500/12', text: 'text-rose-700 dark:text-rose-300' },
  'Tiếng Anh': { bg: 'bg-emerald-50 dark:bg-emerald-500/12', text: 'text-emerald-700 dark:text-emerald-300' },
  'Vật Lý': { bg: 'bg-amber-50 dark:bg-amber-500/12', text: 'text-amber-700 dark:text-amber-300' },
  'Hóa Học': { bg: 'bg-orange-50 dark:bg-orange-500/12', text: 'text-orange-700 dark:text-orange-300' },
  'Sinh Học': { bg: 'bg-teal-50 dark:bg-teal-500/12', text: 'text-teal-700 dark:text-teal-300' },
  'Lịch Sử': { bg: 'bg-yellow-50 dark:bg-yellow-500/12', text: 'text-yellow-800 dark:text-yellow-300' },
  'Địa Lý': { bg: 'bg-sky-50 dark:bg-sky-500/12', text: 'text-sky-700 dark:text-sky-300' },
  'Tin Học': { bg: 'bg-stone-100 dark:bg-white/10', text: 'text-stone-700 dark:text-stone-200' },
  'GDCD': { bg: 'bg-lime-50 dark:bg-lime-500/12', text: 'text-lime-700 dark:text-lime-300' },
  'Thể Dục': { bg: 'bg-emerald-50 dark:bg-emerald-500/12', text: 'text-emerald-700 dark:text-emerald-300' },
  'GDQP-AN': { bg: 'bg-amber-50 dark:bg-amber-500/12', text: 'text-amber-800 dark:text-amber-300' },
  'Chào cờ': { bg: 'bg-red-50 dark:bg-red-500/12', text: 'text-red-700 dark:text-red-300' },
  'Sinh hoạt lớp': { bg: 'bg-orange-50 dark:bg-orange-500/12', text: 'text-orange-700 dark:text-orange-300' },
  'Tự học': { bg: 'bg-stone-100 dark:bg-stone-500/10', text: 'text-stone-600 dark:text-stone-300' },
  'Bồi dưỡng': { bg: 'bg-amber-50 dark:bg-amber-500/12', text: 'text-amber-700 dark:text-amber-300' },
};

function getSubjectStyle(subject: string) {
  if (!subject) return { bg: 'bg-stone-100 dark:bg-white/[0.04]', text: 'text-stone-600 dark:text-stone-300' };
  for (const [key, val] of Object.entries(SUBJECT_STYLES)) {
    if (subject.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-800 dark:text-amber-300' };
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
  const [timetable, setTimetable] = useState<Timetable>(() => loadTimetableFromStorage() || INITIAL_TIMETABLE);
  const [sessionFilter, setSessionFilter] = useState<'all' | 'morning' | 'afternoon'>('all');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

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

  const todaySchedule: Record<string, ScheduleSlot> = timetable.schedule[todayKey] || {};
  const morningSlots = MORNING_PERIODS.filter((p) => todaySchedule[p.key]?.subject?.trim());
  const afternoonSlots = AFTERNOON_PERIODS.filter((p) => todaySchedule[p.key]?.subject?.trim());
  const hasAfternoon = afternoonSlots.length > 0;
  const totalClassesCount = morningSlots.length + afternoonSlots.length;
  const isWeekend = todayKey === 'CN' || todayKey === '7';
  const isOffDay = isWeekend || totalClassesCount === 0;
  const nextMondaySchedule: Record<string, ScheduleSlot> = timetable.schedule['2'] || {};
  const nextMondayFirstSubject = nextMondaySchedule['1']?.subject?.trim();

  let liveStatusText = 'Ngoài giờ học';
  let livePeriodKey: string | null = null;
  let isRecess = false;

  if (isWeekend) {
    liveStatusText = 'Nghỉ cuối tuần';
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
    <div className="relative w-full h-full flex items-stretch">
      <div className="rounded-2xl border border-[#E7E0D6] dark:border-white/10 bg-white dark:bg-[#1A1614] w-full overflow-hidden flex flex-col justify-between">
        <div className="px-5 py-3 bg-stone-50 dark:bg-white/[0.03] border-b border-stone-200/80 dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-red-700 dark:text-amber-400" />
            <span className="font-sans text-[11px] font-bold uppercase tracking-wide text-stone-700 dark:text-stone-300">
              Lịch học hôm nay
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-sans font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1 text-stone-500 dark:text-stone-400">
              <Clock className="w-3 h-3" />
              {formattedTime}
            </span>
            <span className="w-px h-3 bg-stone-300 dark:bg-white/15" />
            <span className={!isOffDay ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}>
              {!isOffDay ? 'Ngày học' : 'Nghỉ'}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-white tracking-tight">
                {currentDayInfo.fullLabel}
              </h2>
              <span className="font-sans text-xs tabular-nums text-stone-500 dark:text-stone-400 shrink-0">
                {formattedDate} • {totalClassesCount > 0 ? `${totalClassesCount} tiết` : isWeekend ? 'Nghỉ học' : 'Trống'}
              </span>
            </div>

            <div className="mt-2.5">
              <div
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isOffDay
                    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-400/25'
                    : livePeriodKey
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-400/25'
                    : isRecess
                    ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-200/80 dark:border-orange-400/25'
                    : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isOffDay
                      ? 'bg-amber-500'
                      : livePeriodKey
                      ? 'bg-emerald-600'
                      : isRecess
                      ? 'bg-orange-500'
                      : 'bg-stone-400'
                  }`}
                />
                <span className="truncate max-w-[290px]">{liveStatusText}</span>
              </div>
            </div>
          </div>

          {!isOffDay && hasAfternoon && (
            <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1 p-0.5 rounded-xl bg-stone-100 dark:bg-white/[0.05]">
                {([
                  { id: 'all', label: `Tất cả (${totalClassesCount})` },
                  { id: 'morning', label: `Sáng (${morningSlots.length})` },
                  { id: 'afternoon', label: `Chiều (${afternoonSlots.length})` },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSessionFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      sessionFilter === tab.id
                        ? 'bg-white dark:bg-red-700 text-red-700 dark:text-white'
                        : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isOffDay ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl p-6 text-center space-y-3 bg-stone-50 dark:bg-white/[0.03] border border-stone-200/80 dark:border-white/[0.08]">
              <div className="w-11 h-11 rounded-xl border border-stone-200 dark:border-white/10 text-red-700 dark:text-amber-300 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-stone-900 dark:text-white">
                  {isWeekend ? 'Nghỉ cuối tuần' : 'Chưa có lịch học hôm nay'}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs mx-auto leading-relaxed">
                  {isWeekend
                    ? nextMondayFirstSubject
                      ? `Tiết 1 sáng Thứ Hai: ${nextMondayFirstSubject}.`
                      : 'Chuẩn bị cho tiết đầu tiên tuần mới.'
                    : 'Ban cán sự có thể cập nhật thời khóa biểu mới trong mục Thời khóa biểu.'}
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
                    className={`flex items-center justify-between p-2.5 rounded-xl transition-colors duration-150 border ${
                      isLiveNow
                        ? 'bg-red-50/90 dark:bg-red-500/15 border-red-500/50 dark:border-amber-400/50'
                        : hasSubject
                        ? 'bg-stone-50 dark:bg-white/[0.04] border-stone-200/75 dark:border-white/[0.08] hover:border-red-300/70 dark:hover:border-amber-400/25'
                        : 'bg-stone-50/40 dark:bg-white/[0.02] border-stone-200/40 dark:border-white/[0.04] opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-sans text-[11px] font-bold border ${
                          isLiveNow
                            ? 'bg-red-700 dark:bg-amber-500 text-white border-red-700 dark:border-amber-400'
                            : `${style.bg} ${style.text} border-stone-200/60 dark:border-white/10`
                        }`}
                      >
                        {p.num}
                      </div>

                      <div className="min-w-0 truncate">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-xs truncate ${hasSubject ? 'text-stone-900 dark:text-white' : 'text-stone-400'}`}>
                            {subjectName}
                          </span>
                          {p.session === 'afternoon' && sessionFilter === 'all' && (
                            <span className="text-[9px] font-sans px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
                              Chiều
                            </span>
                          )}
                          {isLiveNow && (
                            <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              Đang học
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 truncate tabular-nums">
                          <span className="font-sans">{p.time}</span>
                          {hasSubject && slot.teacher && <span className="truncate">• {slot.teacher}</span>}
                        </div>
                      </div>
                    </div>

                      <div className="shrink-0">
                        {isPast ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Xong</span>
                          </span>
                        ) : hasSubject ? (
                          <span className="text-[10px] font-sans font-semibold text-stone-500 dark:text-stone-400 px-1.5 py-0.5 rounded-md bg-stone-100 dark:bg-white/[0.06]">
                            {slot.room ? slot.room.replace('Phòng ', 'P.') : 'P.204'}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!isOffDay && (
              <div className="pt-2 border-t border-stone-200/80 dark:border-white/[0.08] flex items-center justify-between">
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  Đồng bộ theo giờ học thực tế
                </span>
                <Link
                  to="/thoi-khoa-bieu"
                  className="text-xs font-semibold text-red-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
                >
                  <span>Đầy đủ</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        </div>
    </div>
  );
};

export default ClassHeroShowcase;
