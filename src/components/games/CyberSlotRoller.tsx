import React, { useState, useEffect, useRef } from 'react';
import { cyberAudio } from '@/utils/cyberAudio';
import { Dices, Zap } from 'lucide-react';

interface SlotCandidate {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

interface CyberSlotRollerProps {
  candidates: SlotCandidate[];
  isSpinning: boolean;
  onSpinStart: () => void;
  onSpinEnd: (winner: SlotCandidate) => void;
  soundEnabled?: boolean;
}

export const CyberSlotRoller: React.FC<CyberSlotRollerProps> = ({
  candidates,
  isSpinning,
  onSpinStart,
  onSpinEnd,
  soundEnabled = true,
}) => {
  const [slotNumber, setSlotNumber] = useState('??');
  const [slotName, setSlotName] = useState('Sẵn sàng quay số...');
  const [slotRole, setSlotRole] = useState('Lớp 11A10 THPT Cát Tiên');
  const [isWaitingSuspense, setIsWaitingSuspense] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const candidatesRef = useRef<SlotCandidate[]>(candidates);
  const onSpinEndRef = useRef(onSpinEnd);
  const soundEnabledRef = useRef(soundEnabled);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  useEffect(() => {
    onSpinEndRef.current = onSpinEnd;
  }, [onSpinEnd]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (candidates.length === 0 && !isSpinning) {
      setSlotNumber('--');
      setSlotName('Chưa có học sinh nào');
      setSlotRole('Vui lòng thêm hoặc khôi phục danh sách');
    } else if (!isSpinning && !isWaitingSuspense && slotNumber === '--') {
      setSlotNumber('??');
      setSlotName('Sẵn sàng quay số...');
      setSlotRole('Lớp 11A10 THPT Cát Tiên');
    }
  }, [candidates.length, isSpinning, isWaitingSuspense, slotNumber]);

  useEffect(() => {
    if (!isSpinning) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      isAnimatingRef.current = false;
      setIsWaitingSuspense(false);
      return;
    }

    const list = candidatesRef.current;
    if (list.length === 0 || isAnimatingRef.current) return;

    isAnimatingRef.current = true;
    const spinList = [...list];
    let count = 0;
    const maxTicks = spinList.length === 1 ? 12 : 40;
    let speed = 40;

    const tick = () => {
      count++;
      const randomIdx = Math.floor(Math.random() * spinList.length);
      const student = spinList[randomIdx];
      setSlotNumber(String(randomIdx + 1).padStart(2, '0'));
      setSlotName(student.fullName);
      setSlotRole(student.role || student.group || 'Học sinh 11A10');
      if (soundEnabledRef.current) {
        cyberAudio.playTick();
      }

      if (count < maxTicks) {
        if (count > maxTicks - 8) {
          speed += 45;
        } else if (count > maxTicks - 16) {
          speed += 18;
        }
        timerRef.current = setTimeout(tick, speed);
      } else {
        // Chốt kết quả khớp hoàn toàn với số & tên hiển thị cuối cùng
        const winnerIndex = Math.floor(Math.random() * spinList.length);
        const winner = spinList[winnerIndex];
        setSlotNumber(String(winnerIndex + 1).padStart(2, '0'));
        setSlotName(winner.fullName);
        setSlotRole(winner.role || winner.group || 'Học sinh 11A10');
        setIsWaitingSuspense(true);
        if (soundEnabledRef.current) {
          cyberAudio.playWin();
        }

        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          isAnimatingRef.current = false;
          setIsWaitingSuspense(false);
          onSpinEndRef.current(winner);
        }, 1500);
      }
    };

    timerRef.current = setTimeout(tick, speed);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      isAnimatingRef.current = false;
    };
  }, [isSpinning]);

  return (
    <div className="w-full max-w-xs sm:max-w-md mx-auto p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white/90 dark:bg-slate-950/85 border border-indigo-200 dark:border-indigo-500/30 shadow-xl dark:shadow-2xl backdrop-blur-xl text-center space-y-4 sm:space-y-6 relative overflow-hidden">
      {/* Vệt sáng trang trí Cyber */}
      <div className="absolute -top-12 -right-12 w-36 h-36 bg-cyan-500/15 dark:bg-cyan-500/20 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-purple-500/15 dark:bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />

      {/* Tiêu đề máy xèng */}
      <div className="flex items-center justify-center gap-2 text-[10px] sm:text-xs font-mono text-indigo-600 dark:text-cyan-400 font-bold uppercase tracking-widest">
        <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 dark:text-amber-400 animate-pulse" />
        <span>11A10 CYBER LOTTO ROLLER</span>
      </div>

      {/* Cửa sổ hiển thị cuộn máy xèng */}
      <div
        className={`p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-slate-900 dark:bg-black/85 border-2 shadow-inner space-y-2 sm:space-y-3 relative overflow-hidden transition-colors ${
          isWaitingSuspense
            ? 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
            : 'border-indigo-500/40'
        }`}
      >
        {/* Số thứ tự lớn */}
        <div className="flex items-center justify-center">
          <div
            className={`font-mono font-black text-4xl sm:text-6xl tracking-wider transition-all duration-75 ${
              isSpinning && !isWaitingSuspense
                ? 'text-cyan-400 scale-105 blur-[0.5px]'
                : 'text-amber-400 drop-shadow-[0_0_20px_rgba(245,158,11,0.6)]'
            }`}
          >
            {slotNumber}
          </div>
        </div>

        {/* Tên học sinh */}
        <div
          className={`font-display font-bold text-lg sm:text-2xl transition-colors duration-75 min-h-[32px] sm:min-h-[40px] flex items-center justify-center px-1 leading-snug ${
            isSpinning && !isWaitingSuspense
              ? 'text-indigo-200'
              : isWaitingSuspense
              ? 'text-amber-200'
              : 'text-white'
          }`}
        >
          {slotName}
        </div>

        {/* Thông tin vai trò / tổ */}
        <div className="text-[10px] sm:text-xs font-mono text-slate-400">
          {slotRole}
        </div>

        {/* Khung quét Laser scanline */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/5 to-transparent pointer-events-none animate-pulse" />
      </div>

      {/* Nút bấm Gạt Cần Quay */}
      <button
        type="button"
        disabled={isSpinning || isWaitingSuspense || candidates.length === 0}
        onClick={onSpinStart}
        className={`w-full py-3 sm:py-4 px-4 sm:px-6 rounded-xl sm:rounded-2xl font-display font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xl flex items-center justify-center gap-2 active:scale-95 ${
          isSpinning || isWaitingSuspense
            ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            : candidates.length === 0
            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-indigo-600/35 hover:shadow-indigo-600/55 cursor-pointer'
        }`}
      >
        <Dices className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
        <span>
          {candidates.length === 0
            ? 'Chưa có học sinh'
            : isSpinning && !isWaitingSuspense
            ? 'Đang quay số xèng...'
            : isWaitingSuspense
            ? 'Đang chốt số...'
            : `Gạt cần quay số (${candidates.length} bạn)`}
        </span>
      </button>
    </div>
  );
};
