import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Flame, Play, RotateCcw, Trophy, Zap, AlertTriangle } from 'lucide-react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import { getAvatarGradient, getGivenName } from '@/utils/nameUtils';

export interface MiniGameProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
  className?: string;
}

type SpeedMode = 'fast' | 'normal' | 'dramatic';

const SPEED_CONFIG: Record<SpeedMode, { label: string; durationMs: number }> = {
  fast: { label: 'Nhanh', durationMs: 4000 },
  normal: { label: 'Chuẩn', durationMs: 7000 },
  dramatic: { label: 'Kịch tính', durationMs: 11000 },
};

function playSfx(enabled: boolean | undefined, fn: () => void) {
  if (enabled === false) return;
  try {
    fn();
  } catch {
    // ignore audio failures
  }
}

export const BombPassGame: React.FC<MiniGameProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
  className = '',
}) => {
  const [speed, setSpeed] = useState<SpeedMode>('normal');
  const [phase, setPhase] = useState<'idle' | 'active' | 'exploded'>('idle');
  const [holderIdx, setHolderIdx] = useState<number>(-1);
  const [progress, setProgress] = useState<number>(0); // 0 -> 1
  const [timeLeftSec, setTimeLeftSec] = useState<number>(0);
  const [winner, setWinner] = useState<StudentCandidate | null>(null);
  const [hopCount, setHopCount] = useState<number>(0);

  const hopTimerRef = useRef<number | null>(null);
  const tickIntervalRef = useRef<number | null>(null);
  const winnerTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef<boolean>(false);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const clearAllTimers = useCallback(() => {
    cancelledRef.current = true;
    if (hopTimerRef.current !== null) {
      window.clearTimeout(hopTimerRef.current);
      hopTimerRef.current = null;
    }
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    if (winnerTimerRef.current !== null) {
      window.clearTimeout(winnerTimerRef.current);
      winnerTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Reset when candidates change
  useEffect(() => {
    clearAllTimers();
    setPhase('idle');
    setHolderIdx(-1);
    setProgress(0);
    setTimeLeftSec(0);
    setWinner(null);
    setHopCount(0);
  }, [candidates, clearAllTimers]);

  const startBombGame = useCallback(() => {
    if (candidates.length === 0) return;
    clearAllTimers();
    cancelledRef.current = false;

    const totalMs = SPEED_CONFIG[speed].durationMs;
    const startTime = performance.now();
    let currentIdx = Math.floor(Math.random() * candidates.length);
    let hops = 1;
    let sirenPlayed = false;

    setWinner(null);
    setPhase('active');
    setHolderIdx(currentIdx);
    setProgress(0);
    setTimeLeftSec(totalMs / 1000);
    setHopCount(1);

    playSfx(soundEnabledRef.current, () => cyberAudio.playClick());

    // Handle 1-student edge case gracefully
    if (candidates.length === 1) {
      const quickMs = 1800;
      const singleStart = performance.now();
      tickIntervalRef.current = window.setInterval(() => {
        if (cancelledRef.current) return;
        const p = Math.min(1, (performance.now() - singleStart) / quickMs);
        setProgress(p);
        setTimeLeftSec(Math.max(0, (quickMs * (1 - p)) / 1000));
        if (p >= 1) {
          clearAllTimers();
          const chosen = candidates[0];
          setPhase('exploded');
          setWinner(chosen);
          playSfx(soundEnabledRef.current, () => cyberAudio.playFanfare());
          winnerTimerRef.current = window.setTimeout(() => {
            onSelectWinnerRef.current(chosen);
          }, 1400);
        }
      }, 60);
      return;
    }

    // Smooth countdown HUD updater
    tickIntervalRef.current = window.setInterval(() => {
      if (cancelledRef.current) return;
      const elapsed = performance.now() - startTime;
      const p = Math.min(1, elapsed / totalMs);
      setProgress(p);
      setTimeLeftSec(Math.max(0, (totalMs - elapsed) / 1000));
      if (p >= 0.78 && !sirenPlayed) {
        sirenPlayed = true;
        playSfx(soundEnabledRef.current, () => cyberAudio.playSirenAlert());
      }
    }, 60);

    // Recursive hopping scheduler with tension acceleration curve
    const scheduleHop = () => {
      if (cancelledRef.current) return;
      const elapsed = performance.now() - startTime;
      const ratio = elapsed / totalMs;

      if (ratio >= 1) {
        clearAllTimers();
        const chosen = candidates[currentIdx];
        setProgress(1);
        setTimeLeftSec(0);
        setPhase('exploded');
        setWinner(chosen);

        playSfx(soundEnabledRef.current, () => cyberAudio.playTargetLock());
        playSfx(soundEnabledRef.current, () => cyberAudio.playFanfare());
        try {
          confetti({
            particleCount: 95,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#ef4444', '#f97316', '#fbbf24', '#fef08a'],
          });
        } catch {
          // ignore confetti errors
        }

        winnerTimerRef.current = window.setTimeout(() => {
          onSelectWinnerRef.current(chosen);
        }, 1500);
        return;
      }

      // Pick a different student next
      let nextIdx = currentIdx;
      while (nextIdx === currentIdx) {
        nextIdx = Math.floor(Math.random() * candidates.length);
      }
      currentIdx = nextIdx;
      hops += 1;
      setHolderIdx(currentIdx);
      setHopCount(hops);

      if (ratio > 0.62) {
        playSfx(soundEnabledRef.current, () => cyberAudio.playHeartbeat());
      } else {
        playSfx(soundEnabledRef.current, () => cyberAudio.playTick());
      }

      // Delay accelerates fast from ~280ms down to ~85ms, then brief suspense freeze near end
      let delayMs = 280 - ratio * 195;
      if (ratio > 0.85) {
        delayMs = 180 + (ratio - 0.85) * 1400;
      }
      delayMs = Math.max(75, Math.min(420, delayMs));

      hopTimerRef.current = window.setTimeout(scheduleHop, delayMs);
    };

    hopTimerRef.current = window.setTimeout(scheduleHop, 240);
  }, [candidates, speed, clearAllTimers]);

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-4xl mx-auto p-8 rounded-2xl border border-white/10 bg-slate-900/70 text-center space-y-2 ${className}`}
      >
        <Flame className="w-8 h-8 mx-auto text-orange-400/70" />
        <p className="text-sm font-semibold text-slate-200">Chưa có học sinh trong danh sách</p>
        <p className="text-xs text-slate-400">Hãy thêm ít nhất 1 học sinh để chơi Bom Nổ Hẹn Giờ.</p>
      </div>
    );
  }

  const isDanger = progress >= 0.7;
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const dashOffset = ringCirc * (1 - progress);

  return (
    <div className={`w-full max-w-5xl mx-auto space-y-3 ${className}`}>
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl bg-slate-900/75 border border-orange-500/25 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500/25 to-red-600/25 border border-orange-400/35 flex items-center justify-center shrink-0">
            <Flame className={`w-5 h-5 ${isDanger && phase === 'active' ? 'text-red-400 animate-pulse' : 'text-orange-400'}`} />
          </div>
          <div className="text-left min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              Bom Nổ Hẹn Giờ
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {phase === 'idle'
                ? `${candidates.length} học sinh sẵn sàng trong đấu trường`
                : phase === 'active'
                ? `Đã chuyền bom ${hopCount} lượt • Còn ${timeLeftSec.toFixed(1)}s`
                : `BOOM! Quả bom đã khóa mục tiêu`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Speed selector */}
          <div className="inline-flex rounded-xl bg-slate-950/70 p-0.5 border border-white/10">
            {(Object.keys(SPEED_CONFIG) as SpeedMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                disabled={phase === 'active'}
                onClick={() => setSpeed(mode)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  speed === mode
                    ? 'bg-orange-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                } disabled:opacity-50`}
              >
                {SPEED_CONFIG[mode].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={startBombGame}
            disabled={phase === 'active'}
            className={`px-4 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-lg transition active:scale-95 disabled:opacity-60 ${
              phase === 'exploded'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-amber-500/25'
                : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-400 hover:to-orange-400 text-white shadow-red-500/25'
            }`}
          >
            {phase === 'exploded' ? (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{phase === 'active' ? 'Đang đếm ngược...' : 'Kích hoạt Bom'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Central Fuse / Status HUD */}
      <div
        className={`relative flex items-center justify-between gap-4 px-4 py-3 rounded-2xl border transition-all duration-300 overflow-hidden ${
          phase === 'exploded'
            ? 'bg-gradient-to-r from-red-950/90 via-orange-950/85 to-amber-950/90 border-amber-400/60 shadow-xl shadow-orange-500/20'
            : isDanger && phase === 'active'
            ? 'bg-red-950/70 border-red-500/60 shadow-lg shadow-red-600/20'
            : 'bg-slate-900/70 border-white/10'
        }`}
      >
        {/* Fuse bar background */}
        <div
          className={`absolute inset-y-0 left-0 transition-all duration-75 ${
            phase === 'exploded'
              ? 'bg-amber-500/15'
              : isDanger
              ? 'bg-red-500/20'
              : 'bg-orange-500/15'
          }`}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />

        <div className="relative flex items-center gap-3 z-10">
          {/* SVG Countdown Ring + Bomb Icon */}
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="rgba(148,163,184,0.2)"
                strokeWidth="4.5"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke={phase === 'exploded' ? '#fbbf24' : isDanger ? '#ef4444' : '#f97316'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={dashOffset}
                className="transition-all duration-75"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {phase === 'exploded' ? (
                <Zap className="w-6 h-6 text-amber-300 animate-ping" />
              ) : isDanger && phase === 'active' ? (
                <AlertTriangle className="w-6 h-6 text-red-400 animate-bounce" />
              ) : (
                <span className="text-xl select-none">{phase === 'active' ? '💣' : '⏱️'}</span>
              )}
            </div>
          </div>

          <div className="text-left">
            <div className="text-[11px] font-bold uppercase tracking-wider text-orange-300/90">
              {phase === 'exploded'
                ? 'ĐÃ PHÁT NỔ'
                : phase === 'active'
                ? isDanger
                  ? 'NGUY HIỂM! SẮP NỔ!'
                  : 'Đang giữ bom'
                : 'Sẵn sàng'}
            </div>
            <div className="text-base sm:text-xl font-black text-white">
              {phase === 'exploded' && winner
                ? winner.fullName
                : phase === 'active' && holderIdx >= 0 && candidates[holderIdx]
                ? candidates[holderIdx].fullName
                : 'Nhấn "Kích hoạt Bom" để bắt đầu'}
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right shrink-0">
          <div className="font-sans text-2xl sm:text-3xl font-black tabular-nums text-white">
            {phase === 'active'
              ? `${timeLeftSec.toFixed(1)}s`
              : phase === 'exploded'
              ? 'BOOM!'
              : `${(SPEED_CONFIG[speed].durationMs / 1000).toFixed(0)}s`}
          </div>
        </div>
      </div>

      {/* Arena Grid */}
      <div
        className={`relative p-3 sm:p-4 rounded-2xl border border-white/10 bg-[#080d1a] max-h-[380px] sm:max-h-[460px] overflow-y-auto custom-scrollbar ${
          phase === 'exploded' ? 'ring-2 ring-amber-400/50' : ''
        }`}
      >
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2">
          {candidates.map((student, idx) => {
            const isHolder = holderIdx === idx && phase === 'active';
            const isBoomWinner = holderIdx === idx && phase === 'exploded';
            const givenName = getGivenName(student.fullName) || student.fullName;
            const gradient = getAvatarGradient(student.fullName);

            return (
              <div
                key={`${student.id}-${idx}`}
                className={`relative rounded-xl p-2 border transition-all duration-150 select-none flex flex-col items-center justify-center gap-1 min-h-[72px] ${
                  isBoomWinner
                    ? 'scale-110 z-20 bg-gradient-to-br from-amber-500/35 to-red-600/45 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.65)] ring-2 ring-amber-300'
                    : isHolder
                    ? isDanger
                      ? 'scale-105 z-10 bg-red-600/35 border-red-400 shadow-[0_0_22px_rgba(239,68,68,0.65)]'
                      : 'scale-105 z-10 bg-orange-500/30 border-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.55)]'
                    : phase === 'exploded'
                    ? 'bg-slate-900/40 border-white/5 opacity-35 scale-95'
                    : 'bg-slate-900/75 border-white/10 hover:border-white/25'
                }`}
              >
                {/* Floating Bomb Badge */}
                {isHolder && (
                  <span className="absolute -top-2.5 -right-2 text-lg leading-none animate-bounce drop-shadow">
                    💣
                  </span>
                )}
                {isBoomWinner && (
                  <span className="absolute -top-2.5 -right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                    <Trophy className="w-3.5 h-3.5" />
                  </span>
                )}

                <div
                  className={`w-8 h-8 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-xs font-black text-white shadow-md`}
                >
                  {givenName.charAt(0).toUpperCase()}
                </div>
                <span
                  className={`text-[11px] font-bold text-center truncate w-full ${
                    isBoomWinner
                      ? 'text-amber-200'
                      : isHolder
                      ? 'text-white'
                      : 'text-slate-300'
                  }`}
                >
                  {givenName}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
