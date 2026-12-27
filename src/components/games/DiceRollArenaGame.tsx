import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import { Dices, Crown, RotateCcw, Flame, Users, Sparkles, Zap } from 'lucide-react';

export interface MiniGameProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
  className?: string;
}

type DicePhase = 'idle' | 'rolling' | 'tiebreaker' | 'finished';

interface ContenderRoll {
  student: StudentCandidate;
  die1: number;
  die2: number;
  total: number;
  inSuddenDeath: boolean;
  eliminated: boolean;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6);
}

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const NeonDieFace: React.FC<{
  value: number;
  rolling: boolean;
  highlight: 'idle' | 'winner' | 'tie' | 'dim';
}> = ({ value, rolling, highlight }) => {
  const safeVal = value >= 1 && value <= 6 ? value : 1;
  const pips = PIP_LAYOUTS[safeVal];

  const boxStyle =
    highlight === 'winner'
      ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
      : highlight === 'tie'
      ? 'border-rose-400 bg-rose-500/20 shadow-[0_0_14px_rgba(244,63,94,0.45)]'
      : rolling
      ? 'border-cyan-400/80 bg-cyan-500/15 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
      : highlight === 'dim'
      ? 'border-white/10 bg-slate-900/60 opacity-45'
      : 'border-indigo-400/40 bg-slate-900/90';

  const pipColor =
    highlight === 'winner'
      ? '#fde68a'
      : highlight === 'tie'
      ? '#fecdd3'
      : rolling
      ? '#67e8f9'
      : '#e2e8f0';

  return (
    <div
      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border transition-all duration-150 flex items-center justify-center ${boxStyle} ${
        rolling ? 'animate-pulse scale-95' : ''
      }`}
    >
      <svg viewBox="0 0 100 100" className="w-7 h-7 sm:w-8 sm:h-8">
        {pips.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="10.5" fill={pipColor} />
        ))}
      </svg>
    </div>
  );
};

export const DiceRollArenaGame: React.FC<MiniGameProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
  className = '',
}) => {
  const [contenders, setContenders] = useState<ContenderRoll[]>([]);
  const [phase, setPhase] = useState<DicePhase>('idle');
  const [roundNo, setRoundNo] = useState(1);
  const [winner, setWinner] = useState<StudentCandidate | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);
  const cancelledRef = useRef(false);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const clearAllTimers = useCallback(() => {
    cancelledRef.current = true;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const safePlay = useCallback((fn: () => void) => {
    if (!soundEnabledRef.current) return;
    try {
      fn();
    } catch {
      // ignore audio errors
    }
  }, []);

  const draftContenders = useCallback(() => {
    clearAllTimers();
    cancelledRef.current = false;
    setPhase('idle');
    setRoundNo(1);
    setWinner(null);

    if (candidates.length === 0) {
      setContenders([]);
      return;
    }

    const picked = shuffle(candidates).slice(0, Math.min(8, candidates.length));
    setContenders(
      picked.map((student) => ({
        student,
        die1: 6,
        die2: 6,
        total: 0,
        inSuddenDeath: false,
        eliminated: false,
      }))
    );
  }, [candidates, clearAllTimers]);

  useEffect(() => {
    draftContenders();
    return clearAllTimers;
  }, [draftContenders, clearAllTimers]);

  const runRollRound = useCallback(
    (currentList: ContenderRoll[], activeIds: Set<string>, currentRound: number) => {
      if (cancelledRef.current) return;

      setRoundNo(currentRound);
      setPhase(currentRound > 1 ? 'tiebreaker' : 'rolling');
      safePlay(() => cyberAudio.playClick());

      let ticks = 0;
      const totalTicks = currentRound > 1 ? 14 : 16;

      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        if (cancelledRef.current) return;
        ticks += 1;
        setContenders((prev) =>
          prev.map((c) => {
            if (!activeIds.has(c.student.id)) return c;
            const d1 = rollDie();
            const d2 = rollDie();
            return { ...c, die1: d1, die2: d2, total: d1 + d2 };
          })
        );
        if (ticks % 2 === 0) safePlay(() => cyberAudio.playTick());

        if (ticks >= totalTicks) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }

          // Finalize rolls for active contenders
          let maxTotal = -1;
          const rolled = currentList.map((c) => {
            if (!activeIds.has(c.student.id)) {
              return { ...c, eliminated: true, inSuddenDeath: false };
            }
            const d1 = rollDie();
            const d2 = rollDie();
            const total = d1 + d2;
            if (total > maxTotal) maxTotal = total;
            return {
              ...c,
              die1: d1,
              die2: d2,
              total,
              eliminated: false,
              inSuddenDeath: false,
            };
          });

          const leaders = rolled.filter(
            (c) => activeIds.has(c.student.id) && c.total === maxTotal
          );

          if (leaders.length === 1) {
            const champ = leaders[0].student;
            setContenders(
              rolled.map((c) => ({
                ...c,
                eliminated: c.student.id !== champ.id,
                inSuddenDeath: false,
              }))
            );
            setWinner(champ);
            setPhase('finished');
            safePlay(() => cyberAudio.playTargetLock());

            const doneTimer = setTimeout(() => {
              if (!cancelledRef.current) onSelectWinnerRef.current(champ);
            }, 700);
            timersRef.current.push(doneTimer);
          } else {
            // Sudden-death tiebreaker!
            const leaderIds = new Set(leaders.map((l) => l.student.id));
            const nextState = rolled.map((c) => ({
              ...c,
              inSuddenDeath: leaderIds.has(c.student.id),
              eliminated: !leaderIds.has(c.student.id),
            }));
            setContenders(nextState);
            setPhase('tiebreaker');
            safePlay(() => cyberAudio.playSirenAlert());

            const tieTimer = setTimeout(() => {
              if (!cancelledRef.current) {
                runRollRound(nextState, leaderIds, currentRound + 1);
              }
            }, 1150);
            timersRef.current.push(tieTimer);
          }
        }
      }, 95);
    },
    [safePlay]
  );

  const handleStartRoll = useCallback(() => {
    if (candidates.length === 0 || phase === 'rolling' || phase === 'tiebreaker') {
      return;
    }

    if (candidates.length === 1) {
      setWinner(candidates[0]);
      setPhase('finished');
      safePlay(() => cyberAudio.playAccessGranted());
      const t = setTimeout(() => {
        if (!cancelledRef.current) onSelectWinnerRef.current(candidates[0]);
      }, 400);
      timersRef.current.push(t);
      return;
    }

    clearAllTimers();
    cancelledRef.current = false;
    setWinner(null);

    const active =
      contenders.length > 0 && phase === 'idle'
        ? contenders
        : shuffle(candidates)
            .slice(0, Math.min(8, candidates.length))
            .map((student) => ({
              student,
              die1: 6,
              die2: 6,
              total: 0,
              inSuddenDeath: false,
              eliminated: false,
            }));

    setContenders(active);
    runRollRound(
      active,
      new Set(active.map((c) => c.student.id)),
      1
    );
  }, [candidates, clearAllTimers, contenders, phase, runRollRound, safePlay]);

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-2xl mx-auto p-8 rounded-2xl bg-slate-950/70 border border-white/10 text-center space-y-3 ${className}`}
      >
        <Dices className="w-10 h-10 text-slate-500 mx-auto" />
        <p className="text-sm font-semibold text-slate-300">
          Chưa có học sinh nào để đổ xí ngầu!
        </p>
        <p className="text-xs text-slate-500">
          Hãy đặt lại danh sách đã gọi hoặc thêm học sinh mới.
        </p>
      </div>
    );
  }

  const isBusy = phase === 'rolling' || phase === 'tiebreaker';

  return (
    <div className={`w-full space-y-4 ${className}`}>
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/70 border border-indigo-500/25">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Dices className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <div className="text-sm font-black text-white tracking-tight">
              Đổ Xí Ngầu Tốc Độ Cyber
            </div>
            <div className="text-[11px] font-mono text-cyan-300/80 flex items-center gap-1.5">
              <Users className="w-3 h-3" />
              <span>
                {contenders.length} tay đổ • 2 xúc xắc neon • Tự phân thắng bại khi hòa
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {roundNo > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[11px] font-mono font-bold inline-flex items-center gap-1 animate-pulse">
              <Flame className="w-3 h-3" />
              Hiệp phụ #{roundNo - 1}
            </span>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              draftContenders();
              safePlay(() => cyberAudio.playClick());
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Đổi nhóm</span>
          </button>
        </div>
      </div>

      {/* Arena Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {contenders.map((c) => {
          const isWinner = winner?.id === c.student.id;
          const isTied = phase === 'tiebreaker' && c.inSuddenDeath;
          const isActiveRolling =
            (phase === 'rolling' && !c.eliminated) ||
            (phase === 'tiebreaker' && c.inSuddenDeath);

          const cardTone = isWinner
            ? 'bg-gradient-to-b from-amber-500/25 via-slate-900/90 to-amber-950/50 border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.3)] scale-[1.03]'
            : isTied
            ? 'bg-gradient-to-b from-rose-500/20 via-slate-900/90 to-rose-950/40 border-rose-400/70 shadow-[0_0_18px_rgba(244,63,94,0.25)]'
            : c.eliminated
            ? 'bg-slate-950/45 border-white/5 opacity-45'
            : 'bg-slate-950/80 border-white/10 hover:border-cyan-400/40';

          const dieHighlight = isWinner
            ? 'winner'
            : isTied
            ? 'tie'
            : c.eliminated
            ? 'dim'
            : 'idle';

          return (
            <div
              key={c.student.id}
              className={`rounded-2xl border p-3 flex flex-col items-center gap-2.5 transition-all duration-200 relative overflow-hidden ${cardTone}`}
            >
              {isWinner && (
                <div className="absolute top-1.5 right-1.5">
                  <Crown className="w-4 h-4 text-amber-300 drop-shadow" />
                </div>
              )}
              {isTied && !isWinner && (
                <div className="absolute top-1.5 right-1.5">
                  <Flame className="w-4 h-4 text-rose-400 animate-pulse" />
                </div>
              )}

              <div
                title={c.student.fullName}
                className="text-xs font-bold text-white text-center line-clamp-2 min-h-[2rem] flex items-center justify-center leading-tight px-1"
              >
                {c.student.fullName}
              </div>

              <div className="flex items-center justify-center gap-1.5">
                <NeonDieFace
                  value={c.die1}
                  rolling={isActiveRolling}
                  highlight={dieHighlight}
                />
                <NeonDieFace
                  value={c.die2}
                  rolling={isActiveRolling}
                  highlight={dieHighlight}
                />
              </div>

              <div
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-black ${
                  isWinner
                    ? 'bg-amber-400/25 text-amber-200 border border-amber-400/50'
                    : isTied
                    ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                    : 'bg-white/5 text-cyan-300 border border-white/10'
                }`}
              >
                {c.total > 0 ? `${c.total} điểm` : 'Sẵn sàng'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Bar */}
      <div className="flex flex-col items-center gap-2 pt-1">
        {phase === 'tiebreaker' && (
          <div className="text-xs font-mono font-bold text-rose-300 flex items-center gap-1.5 animate-pulse">
            <Zap className="w-3.5 h-3.5" />
            <span>Hòa điểm cao nhất! Đang tự động đổ hiệp phụ...</span>
          </div>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={handleStartRoll}
          className={`px-6 py-3 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2 transition-all active:scale-95 ${
            isBusy
              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:brightness-110 text-white shadow-xl shadow-cyan-500/25 cursor-pointer'
          }`}
        >
          {phase === 'rolling' ? (
            <>
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Đang đổ xí ngầu...</span>
            </>
          ) : phase === 'tiebreaker' ? (
            <>
              <Flame className="w-4 h-4 animate-pulse" />
              <span>Đang phân thắng bại...</span>
            </>
          ) : phase === 'finished' ? (
            <>
              <RotateCcw className="w-4 h-4" />
              <span>Đổ ván mới</span>
            </>
          ) : (
            <>
              <Dices className="w-4 h-4" />
              <span>Bắt Đầu Đổ Xí Ngầu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DiceRollArenaGame;
