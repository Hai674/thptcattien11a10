import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import {
  Swords,
  Trophy,
  Zap,
  RotateCcw,
  FastForward,
  Users,
  Crown,
  Sparkles,
  Play,
} from 'lucide-react';

export interface MiniGameProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
  className?: string;
}

type TournamentPhase = 'idle' | 'running' | 'finished';

interface BracketMatch {
  id: string;
  roundIdx: number;
  matchIdx: number;
  p1: StudentCandidate;
  p2: StudentCandidate | null; // null = BYE (auto-advance)
  winner: StudentCandidate | null;
  status: 'pending' | 'fighting' | 'done';
  power1: number;
  power2: number;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return parts.slice(-2).join(' ');
}

function getRoundLabel(roundIdx: number, totalExpectedRounds: number): string {
  const remaining = totalExpectedRounds - roundIdx;
  if (remaining === 1) return 'Chung kết';
  if (remaining === 2) return 'Bán kết';
  if (remaining === 3) return 'Tứ kết';
  return `Vòng ${roundIdx + 1}`;
}

function createMatchesFromPlayers(
  players: StudentCandidate[],
  roundIdx: number
): BracketMatch[] {
  const matches: BracketMatch[] = [];
  for (let i = 0; i < players.length; i += 2) {
    const p1 = players[i];
    const p2 = players[i + 1] ?? null;
    matches.push({
      id: `r${roundIdx}-m${i / 2}`,
      roundIdx,
      matchIdx: i / 2,
      p1,
      p2,
      winner: p2 === null ? p1 : null,
      status: p2 === null ? 'done' : 'pending',
      power1: 0,
      power2: 0,
    });
  }
  return matches;
}

function estimateTotalRounds(playerCount: number): number {
  if (playerCount <= 1) return 1;
  return Math.ceil(Math.log2(playerCount));
}

export const BracketBattleGame: React.FC<MiniGameProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
  className = '',
}) => {
  const [bracketSize, setBracketSize] = useState<8 | 16>(8);
  const [phase, setPhase] = useState<TournamentPhase>('idle');
  const [rounds, setRounds] = useState<BracketMatch[][]>([]);
  const [expectedRounds, setExpectedRounds] = useState(3);
  const [champion, setChampion] = useState<StudentCandidate | null>(null);
  const [activeMatch, setActiveMatch] = useState<BracketMatch | null>(null);
  const [clashFlash, setClashFlash] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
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
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      if (!cancelledRef.current) fn();
    }, ms);
    timersRef.current.push(t);
    return t;
  }, []);

  const safePlay = useCallback((fn: () => void) => {
    if (!soundEnabledRef.current) return;
    try {
      fn();
    } catch {
      // ignore audio errors in restricted browsers
    }
  }, []);

  const buildInitialBracket = useCallback(
    (size: 8 | 16) => {
      clearAllTimers();
      cancelledRef.current = false;
      setPhase('idle');
      setChampion(null);
      setActiveMatch(null);
      setClashFlash(false);

      if (candidates.length === 0) {
        setRounds([]);
        setExpectedRounds(1);
        return;
      }

      const targetCount = Math.min(candidates.length, size);
      const drafted = shuffle(candidates).slice(0, targetCount);
      setExpectedRounds(estimateTotalRounds(drafted.length));
      setRounds([createMatchesFromPlayers(drafted, 0)]);
    },
    [candidates, clearAllTimers]
  );

  // Rebuild bracket cleanly when candidates or selected size changes
  useEffect(() => {
    buildInitialBracket(bracketSize);
    return clearAllTimers;
  }, [buildInitialBracket, bracketSize, clearAllTimers]);

  const finishWithChampion = useCallback(
    (champ: StudentCandidate) => {
      setActiveMatch(null);
      setClashFlash(false);
      setChampion(champ);
      setPhase('finished');
      safePlay(() => cyberAudio.playAccessGranted());
      schedule(() => {
        onSelectWinnerRef.current(champ);
      }, 650);
    },
    [safePlay, schedule]
  );

  // Instant resolution helper for "Bỏ qua animation"
  const resolveAllInstant = useCallback(() => {
    clearAllTimers();
    cancelledRef.current = false;

    if (rounds.length === 0) return;

    const nextRounds = rounds.map((r) => r.map((m) => ({ ...m })));
    let currentRoundIdx = nextRounds.length - 1;

    while (true) {
      const currentRound = nextRounds[currentRoundIdx];
      const winners: StudentCandidate[] = [];

      for (const m of currentRound) {
        if (m.status !== 'done' || !m.winner) {
          if (!m.p2) {
            m.winner = m.p1;
            m.status = 'done';
          } else {
            const p1Wins = Math.random() < 0.5;
            const winPow = 70 + Math.floor(Math.random() * 30);
            const losePow = 35 + Math.floor(Math.random() * 34);
            m.power1 = p1Wins ? winPow : losePow;
            m.power2 = p1Wins ? losePow : winPow;
            m.winner = p1Wins ? m.p1 : m.p2;
            m.status = 'done';
          }
        }
        winners.push(m.winner);
      }

      if (winners.length <= 1) {
        setRounds(nextRounds);
        if (winners[0]) finishWithChampion(winners[0]);
        return;
      }

      nextRounds.push(createMatchesFromPlayers(winners, currentRoundIdx + 1));
      currentRoundIdx += 1;
    }
  }, [clearAllTimers, finishWithChampion, rounds]);

  const handleStartTournament = useCallback(() => {
    if (candidates.length === 0 || phase === 'running') return;

    // Single student edge case
    if (candidates.length === 1) {
      finishWithChampion(candidates[0]);
      return;
    }

    clearAllTimers();
    cancelledRef.current = false;
    setChampion(null);
    setPhase('running');
    safePlay(() => cyberAudio.playClick());

    // Work from a fresh local snapshot of rounds
    const workingRounds: BracketMatch[][] =
      rounds.length > 0 && rounds[0].length > 0 && phase === 'idle'
        ? rounds.map((r) => r.map((m) => ({ ...m })))
        : [
            createMatchesFromPlayers(
              shuffle(candidates).slice(0, Math.min(candidates.length, bracketSize)),
              0
            ),
          ];

    setExpectedRounds(
      estimateTotalRounds(
        workingRounds[0].reduce((acc, m) => acc + (m.p2 ? 2 : 1), 0)
      )
    );
    setRounds(workingRounds.map((r) => r.map((m) => ({ ...m }))));

    const runStep = (rIdx: number, mIdx: number) => {
      if (cancelledRef.current) return;
      const currentRound = workingRounds[rIdx];

      if (!currentRound) return;

      // Finished all matches in this round
      if (mIdx >= currentRound.length) {
        const winners = currentRound
          .map((m) => m.winner)
          .filter((w): w is StudentCandidate => w !== null);

        if (winners.length <= 1) {
          if (winners[0]) finishWithChampion(winners[0]);
          return;
        }

        const nextRound = createMatchesFromPlayers(winners, rIdx + 1);
        workingRounds.push(nextRound);
        setRounds(workingRounds.map((r) => r.map((m) => ({ ...m }))));
        setActiveMatch(null);
        schedule(() => runStep(rIdx + 1, 0), 420);
        return;
      }

      const match = currentRound[mIdx];

      // BYE match already resolved
      if (!match.p2 || match.status === 'done') {
        schedule(() => runStep(rIdx, mIdx + 1), 160);
        return;
      }

      // Begin clash
      match.status = 'fighting';
      match.power1 = 0;
      match.power2 = 0;
      setActiveMatch({ ...match });
      setClashFlash(true);
      setRounds(workingRounds.map((r) => r.map((m) => ({ ...m }))));
      safePlay(() => cyberAudio.playTick());

      const isFinal = currentRound.length === 1;
      const clashDuration = isFinal ? 900 : 520;

      schedule(() => {
        if (cancelledRef.current) return;
        const p1Wins = Math.random() < 0.5;
        const winPow = 72 + Math.floor(Math.random() * 28);
        const losePow = 36 + Math.floor(Math.random() * 34);
        match.power1 = p1Wins ? winPow : losePow;
        match.power2 = p1Wins ? losePow : winPow;
        match.winner = p1Wins ? match.p1 : match.p2!;
        match.status = 'done';

        setClashFlash(false);
        setActiveMatch({ ...match });
        setRounds(workingRounds.map((r) => r.map((m) => ({ ...m }))));
        safePlay(() => (isFinal ? cyberAudio.playTargetLock() : cyberAudio.playHover()));

        schedule(() => runStep(rIdx, mIdx + 1), isFinal ? 650 : 320);
      }, clashDuration);
    };

    runStep(0, 0);
  }, [
    bracketSize,
    candidates,
    clearAllTimers,
    finishWithChampion,
    phase,
    rounds,
    safePlay,
    schedule,
  ]);

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-2xl mx-auto p-8 rounded-2xl bg-slate-950/70 border border-white/10 text-center space-y-3 ${className}`}
      >
        <Swords className="w-10 h-10 text-slate-500 mx-auto" />
        <p className="text-sm font-semibold text-slate-300">
          Chưa có học sinh nào để mở đấu trường!
        </p>
        <p className="text-xs text-slate-500">
          Hãy đặt lại danh sách đã gọi hoặc thêm học sinh mới.
        </p>
      </div>
    );
  }

  const canChoose16 = candidates.length > 8;
  const totalDrafted =
    rounds[0]?.reduce((sum, m) => sum + (m.p2 ? 2 : 1), 0) ?? Math.min(candidates.length, bracketSize);

  return (
    <div className={`w-full space-y-4 ${className}`}>
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/70 border border-cyan-500/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <div className="text-sm font-black text-white tracking-tight">
              Đấu Trường Loại Trực Tiếp 1v1
            </div>
            <div className="text-[11px] font-sans text-cyan-300/80 flex items-center gap-1.5">
              <Users className="w-3 h-3" />
              <span>{totalDrafted} võ sĩ • Loại trực tiếp đến Quán quân</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canChoose16 && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
              {([8, 16] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  disabled={phase === 'running'}
                  onClick={() => {
                    setBracketSize(sz);
                    safePlay(() => cyberAudio.playClick());
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${
                    bracketSize === sz
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sz} bạn
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={phase === 'running'}
            onClick={() => {
              buildInitialBracket(bracketSize);
              safePlay(() => cyberAudio.playClick());
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Đổi bảng</span>
          </button>
        </div>
      </div>

      {/* Live Clash Arena Banner */}
      <div
        className={`relative rounded-2xl border p-4 sm:p-5 overflow-hidden transition-all duration-300 ${
          champion
            ? 'bg-gradient-to-r from-amber-950/70 via-slate-900/90 to-amber-950/70 border-amber-400/50 shadow-[0_0_30px_rgba(245,158,11,0.2)]'
            : clashFlash
            ? 'bg-gradient-to-r from-rose-950/70 via-indigo-950/80 to-cyan-950/70 border-rose-400/60 shadow-[0_0_35px_rgba(244,63,94,0.3)]'
            : 'bg-slate-950/70 border-white/10'
        }`}
      >
        {champion ? (
          <div className="flex flex-col items-center justify-center gap-2 py-1 text-center animate-in zoom-in-95 duration-300">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-sans font-bold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              <span>Quán quân Đấu Trường</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white drop-shadow-[0_2px_12px_rgba(251,191,36,0.45)]">
              {champion.fullName}
            </div>
          </div>
        ) : activeMatch && activeMatch.p2 ? (
          <div className="space-y-3">
            <div className="text-[11px] font-sans uppercase tracking-widest text-amber-300 font-bold text-center">
              {getRoundLabel(activeMatch.roundIdx, expectedRounds)} • Trận{' '}
              {activeMatch.matchIdx + 1}
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
              <div
                className={`p-2.5 sm:p-3 rounded-xl border text-center transition-all ${
                  activeMatch.winner?.id === activeMatch.p1.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-white scale-[1.03] shadow-lg shadow-emerald-500/20'
                    : activeMatch.status === 'done'
                    ? 'bg-white/[0.02] border-white/5 text-slate-500 opacity-60'
                    : 'bg-cyan-500/10 border-cyan-400/40 text-cyan-100'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm truncate">
                  {activeMatch.p1.fullName}
                </div>
                {activeMatch.status === 'done' && (
                  <div className="text-[10px] font-sans text-emerald-300 mt-0.5">
                    {activeMatch.power1} pts
                  </div>
                )}
              </div>

              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs border transition-transform ${
                  clashFlash
                    ? 'bg-gradient-to-tr from-rose-500 to-amber-400 text-white border-white/60 scale-125 animate-pulse shadow-lg shadow-rose-500/40'
                    : 'bg-slate-900 text-amber-400 border-amber-400/30'
                }`}
              >
                <Zap className="w-4 h-4" />
              </div>

              <div
                className={`p-2.5 sm:p-3 rounded-xl border text-center transition-all ${
                  activeMatch.winner?.id === activeMatch.p2.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-white scale-[1.03] shadow-lg shadow-emerald-500/20'
                    : activeMatch.status === 'done'
                    ? 'bg-white/[0.02] border-white/5 text-slate-500 opacity-60'
                    : 'bg-rose-500/10 border-rose-400/40 text-rose-100'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm truncate">
                  {activeMatch.p2.fullName}
                </div>
                {activeMatch.status === 'done' && (
                  <div className="text-[10px] font-sans text-emerald-300 mt-0.5">
                    {activeMatch.power2} pts
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1">
            <div className="text-left">
              <div className="text-sm font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>
                  {candidates.length === 1
                    ? `Chỉ còn 1 bạn: ${candidates[0].fullName}`
                    : 'Sẵn sàng khai mạc vòng đấu!'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Nhấn bắt đầu để các cặp đấu tự động so tài và tìm ra nhà vô địch.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartTournament}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 via-amber-500 to-orange-500 hover:brightness-110 text-white text-xs sm:text-sm font-black uppercase tracking-wide inline-flex items-center gap-2 shadow-lg shadow-rose-500/25 transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Bắt Đầu Đấu Trường</span>
            </button>
          </div>
        )}
      </div>

      {/* Bracket Columns */}
      {rounds.length > 0 && (
        <div className="overflow-x-auto pb-2 scrollbar-thin">
          <div className="flex items-stretch gap-3 min-w-max px-1">
            {rounds.map((roundMatches, rIdx) => (
              <div
                key={`round-${rIdx}`}
                className="flex flex-col gap-2 min-w-[168px] sm:min-w-[186px]"
              >
                <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-center py-1 px-2 rounded-lg bg-white/5 border border-white/10 text-cyan-300">
                  {getRoundLabel(rIdx, expectedRounds)}
                </div>

                <div className="flex flex-col justify-around flex-1 gap-2">
                  {roundMatches.map((match) => {
                    const isFighting = match.status === 'fighting';
                    const isDone = match.status === 'done';
                    const p1Won = isDone && match.winner?.id === match.p1.id;
                    const p2Won = isDone && match.p2 && match.winner?.id === match.p2.id;

                    return (
                      <div
                        key={match.id}
                        className={`rounded-xl border p-1.5 space-y-1 transition-all duration-200 ${
                          isFighting
                            ? 'bg-rose-950/50 border-rose-400/70 shadow-[0_0_18px_rgba(244,63,94,0.35)] scale-[1.02]'
                            : 'bg-slate-950/75 border-white/10'
                        }`}
                      >
                        <div
                          title={match.p1.fullName}
                          className={`px-2 py-1 rounded-lg text-[11px] flex items-center justify-between gap-1.5 ${
                            p1Won
                              ? 'bg-emerald-500/20 text-emerald-200 font-bold'
                              : isDone
                              ? 'text-slate-500 line-through'
                              : 'text-slate-200'
                          }`}
                        >
                          <span className="truncate">{shortName(match.p1.fullName)}</span>
                          {p1Won && <Trophy className="w-3 h-3 text-amber-400 shrink-0" />}
                        </div>

                        {match.p2 ? (
                          <div
                            title={match.p2.fullName}
                            className={`px-2 py-1 rounded-lg text-[11px] flex items-center justify-between gap-1.5 ${
                              p2Won
                                ? 'bg-emerald-500/20 text-emerald-200 font-bold'
                                : isDone
                                ? 'text-slate-500 line-through'
                                : 'text-slate-200'
                            }`}
                          >
                            <span className="truncate">{shortName(match.p2.fullName)}</span>
                            {p2Won && <Trophy className="w-3 h-3 text-amber-400 shrink-0" />}
                          </div>
                        ) : (
                          <div className="px-2 py-1 rounded-lg text-[10px] font-sans text-amber-300/80 bg-amber-500/10 text-center">
                            Đặc cách (BYE)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {phase === 'running' && (
          <button
            type="button"
            onClick={resolveAllInstant}
            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Bỏ qua • Chốt nhanh</span>
          </button>
        )}

        {phase === 'finished' && (
          <button
            type="button"
            onClick={() => {
              buildInitialBracket(bracketSize);
              safePlay(() => cyberAudio.playClick());
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Mở giải đấu mới</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default BracketBattleGame;
