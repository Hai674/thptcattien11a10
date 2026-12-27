import React, { useState, useEffect, useRef, useCallback } from 'react';
import { cyberAudio } from '@/utils/cyberAudio';
import { Trophy, HelpCircle, Shuffle } from 'lucide-react';

interface StudentCandidate {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

interface MysteryCardDeckProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
}

// Thuật toán xáo bài Fisher-Yates shuffle chuẩn xác suất đồng đều
function shuffleList<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const MysteryCardDeck: React.FC<MysteryCardDeckProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
}) => {
  const [revealedIdx, setRevealedIdx] = useState<number | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const [cardPool, setCardPool] = useState<(StudentCandidate & { cardNo: number })[]>([]);

  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const clearTimers = useCallback(() => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (shuffleTimerRef.current) {
      clearTimeout(shuffleTimerRef.current);
      shuffleTimerRef.current = null;
    }
  }, []);

  // Dọn dẹp toàn bộ timer khi unmount
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Tự động sinh và xáo trộn đầy đủ các lá bài từ danh sách học sinh
  useEffect(() => {
    clearTimers();
    setIsShuffling(false);
    setRevealedIdx(null);
    const shuffled = shuffleList(candidates);
    setCardPool(shuffled.map((c, i) => ({ ...c, cardNo: i + 1 })));
  }, [candidates, clearTimers]);

  const handleCardClick = (idx: number) => {
    if (revealedIdx !== null || isShuffling) return;
    const chosen = cardPool[idx];
    if (!chosen) return;

    clearTimers();
    setRevealedIdx(idx);
    if (soundEnabledRef.current) {
      cyberAudio.playClick();
      cyberAudio.playWin();
    }

    // Chờ lật lá bài ra nhìn rõ tên trong 1.4 giây rồi mới mở popup vinh danh
    revealTimerRef.current = setTimeout(() => {
      revealTimerRef.current = null;
      onSelectWinnerRef.current(chosen);
    }, 1400);
  };

  const handleShuffleNewDeck = () => {
    if (isShuffling || candidates.length === 0) return;
    clearTimers();
    setRevealedIdx(null);
    setIsShuffling(true);
    if (soundEnabledRef.current) {
      cyberAudio.playTick();
    }

    shuffleTimerRef.current = setTimeout(() => {
      shuffleTimerRef.current = null;
      const shuffled = shuffleList(candidates);
      setCardPool(shuffled.map((c, i) => ({ ...c, cardNo: i + 1 })));
      setIsShuffling(false);
      if (soundEnabledRef.current) {
        cyberAudio.playClick();
      }
    }, 350);
  };

  if (candidates.length === 0) {
    return (
      <div className="w-full max-w-md mx-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white/85 dark:bg-slate-950/70 p-8 text-center shadow-sm">
        <div className="mb-3 text-4xl">🃏</div>
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
          Chưa có lá bài nào để rút
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Hãy thêm hoặc khôi phục danh sách học sinh để tạo bộ bài bí ẩn!
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-3 sm:space-y-4 text-center">
      {/* Thanh thông tin & Nút xáo bài */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/85 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 backdrop-blur-sm shadow-sm">
        <div className="flex items-center gap-2 text-left truncate">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping shrink-0" />
          <p className="text-[11px] sm:text-sm text-slate-800 dark:text-slate-200 font-semibold truncate">
            Bộ bài: <span className="text-amber-600 dark:text-amber-400 font-bold">{cardPool.length} lá</span>
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
            • Bấm chọn 1 lá bất kỳ để lật tên
          </span>
        </div>

        <button
          type="button"
          onClick={handleShuffleNewDeck}
          disabled={isShuffling || cardPool.length === 0}
          className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] sm:text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/25 flex items-center gap-1.5 active:scale-95 disabled:opacity-50 shrink-0 cursor-pointer"
        >
          <Shuffle className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isShuffling ? 'animate-spin' : ''}`} />
          <span>{isShuffling ? 'Đang xáo...' : `Xáo trộn ${cardPool.length} lá`}</span>
        </button>
      </div>

      {/* Lưới các lá bài bí ẩn (Responsive từ 3 đến 10 cột) */}
      <div className="max-h-[320px] sm:max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
        <div
          className={`grid gap-1.5 sm:gap-2.5 transition-opacity duration-300 ${
            cardPool.length <= 6
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6 max-w-3xl mx-auto'
              : 'grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10'
          } ${isShuffling ? 'opacity-30 scale-98 pointer-events-none' : 'opacity-100'}`}
        >
          {cardPool.map((card, idx) => {
            const isRevealed = revealedIdx === idx;
            const isOther = revealedIdx !== null && revealedIdx !== idx;

            return (
              <button
                key={`${card.id}-${card.cardNo}`}
                type="button"
                disabled={isOther || isShuffling}
                onClick={() => handleCardClick(idx)}
                className={`h-20 sm:h-28 rounded-lg sm:rounded-xl cursor-pointer transition-all duration-300 select-none text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isOther
                    ? 'opacity-35 scale-95 pointer-events-none'
                    : 'active:scale-95 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/30'
                }`}
                style={{ perspective: '1000px' }}
                title={`Lá bài số #${card.cardNo}`}
              >
                <div
                  className="relative w-full h-full rounded-lg sm:rounded-xl transition-transform duration-500 shadow-md"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Mặt úp lá bài (Facedown) */}
                  <div
                    className="absolute inset-0 w-full h-full rounded-lg sm:rounded-xl bg-gradient-to-b from-indigo-900/95 via-slate-900 to-purple-950/95 border border-indigo-400/30 hover:border-amber-400/70 flex flex-col items-center justify-between p-1.5 sm:p-2 text-center shadow-indigo-500/20 group"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center text-amber-300 font-mono font-bold text-[9px] sm:text-[10px]">
                      {card.cardNo}
                    </div>
                    <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-300/85 group-hover:text-amber-400 group-hover:scale-110 transition-transform" />
                    <span className="text-[9px] text-slate-400 font-mono tracking-tighter">11A10</span>
                  </div>

                  {/* Mặt ngửa khi lật (Faceup) */}
                  <div
                    className="absolute inset-0 w-full h-full rounded-lg sm:rounded-xl bg-gradient-to-br from-amber-500/40 via-slate-900 to-emerald-950 border-2 border-amber-400 flex flex-col items-center justify-center p-1 sm:p-2 text-center space-y-0.5 sm:space-y-1 shadow-2xl"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 animate-bounce" />
                    <span className="text-[10px] sm:text-[11px] font-bold text-white line-clamp-2 leading-tight">
                      {card.fullName}
                    </span>
                    <span className="text-[8px] sm:text-[9px] text-amber-300 font-mono">
                      #{card.cardNo} • 11A10
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
