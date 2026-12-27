import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadMembersFromStorage } from '@/services/memberService';
import { Member } from '@/types';
import { DEFAULT_11A10_STUDENTS, StudentCandidate } from '@/data/classDefaultStudents';
import { LuckyWheelCanvas } from '@/components/games/LuckyWheelCanvas';
import { CyberSlotRoller } from '@/components/games/CyberSlotRoller';
import { MysteryCardDeck } from '@/components/games/MysteryCardDeck';
import { DuckRaceGame } from '@/components/games/DuckRaceGame';
import { UfoAbductionGame } from '@/components/games/UfoAbductionGame';
import { PlinkoDropGame } from '@/components/games/PlinkoDropGame';
import { BombPassGame } from '@/components/games/BombPassGame';
import { MeteorStrikeGame } from '@/components/games/MeteorStrikeGame';
import { BracketBattleGame } from '@/components/games/BracketBattleGame';
import { DiceRollArenaGame } from '@/components/games/DiceRollArenaGame';
import { FlickPrizeWheel331 } from '@/components/games/FlickPrizeWheel331';
import { ScratchTicket320 } from '@/components/games/ScratchTicket320';
import { GlassButton } from '@/components/ui/glass-button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Trophy,
  X,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Users,
  CheckCircle2,
  History,
  Sparkles,
  Layers,
  GraduationCap,
  RefreshCw,
  Disc3,
  Cpu,
  CircleDot,
  Flag,
  Orbit,
  Bomb,
  Crosshair,
  Swords,
  Dices,
  Shuffle,
  ListPlus,
  Gamepad2,
  Keyboard,
  Hand,
  Ticket,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { cyberAudio } from '@/utils/cyberAudio';
import { toast } from 'sonner';

type GameMode =
  | 'wheel'
  | 'flick'
  | 'scratch'
  | 'card'
  | 'slot'
  | 'plinko'
  | 'duck'
  | 'ufo'
  | 'bomb'
  | 'meteor'
  | 'bracket'
  | 'dice';

type GameCategory = 'all' | 'luck' | 'action' | 'versus';

interface GameMeta {
  id: GameMode;
  label: string;
  tagline: string;
  category: Exclude<GameCategory, 'all'>;
  categoryLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  glow: string;
  supportsSpace?: boolean;
}

const GAME_CATALOG: GameMeta[] = [
  {
    id: 'wheel',
    label: 'Vòng Quay Kỳ Diệu',
    tagline: 'Quay tròn đa sắc kịch tính',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: Disc3,
    accent: 'from-cyan-400 to-blue-600',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.28)] border-cyan-400/70',
    supportsSpace: true,
  },
  {
    id: 'flick',
    label: 'Quay Vuốt Tay',
    tagline: 'Vuốt quán tính 8 ô cực mượt',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: Hand,
    accent: 'from-violet-500 to-indigo-600',
    glow: 'shadow-[0_0_24px_rgba(124,58,237,0.3)] border-violet-400/70',
  },
  {
    id: 'scratch',
    label: 'Thẻ Cào May Mắn',
    tagline: 'Cào lớp bạc lộ tên & quà',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: Ticket,
    accent: 'from-amber-400 to-orange-500',
    glow: 'shadow-[0_0_24px_rgba(245,158,11,0.3)] border-amber-400/70',
  },
  {
    id: 'duck',
    label: 'Đua Vịt Đại Chiến',
    tagline: 'Đường đua bứt tốc hồi hộp',
    category: 'action',
    categoryLabel: 'Hành động',
    icon: Flag,
    accent: 'from-yellow-400 to-amber-500',
    glow: 'shadow-[0_0_24px_rgba(250,204,21,0.25)] border-yellow-400/70',
  },
  {
    id: 'slot',
    label: 'Máy Xèng Số Cyber',
    tagline: 'Cuộn số neon tốc độ cao',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: Cpu,
    accent: 'from-amber-400 to-orange-600',
    glow: 'shadow-[0_0_24px_rgba(251,146,60,0.25)] border-amber-400/70',
    supportsSpace: true,
  },
  {
    id: 'card',
    label: 'Lật Bài Bí Ẩn',
    tagline: 'Xáo trộn & chọn lá bài',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: Layers,
    accent: 'from-violet-400 to-fuchsia-600',
    glow: 'shadow-[0_0_24px_rgba(192,132,252,0.25)] border-violet-400/70',
  },
  {
    id: 'ufo',
    label: 'UFO Bắt Cóc',
    tagline: 'Đĩa bay chiếu tia chọn bạn',
    category: 'action',
    categoryLabel: 'Hành động',
    icon: Orbit,
    accent: 'from-emerald-400 to-teal-600',
    glow: 'shadow-[0_0_24px_rgba(52,211,153,0.25)] border-emerald-400/70',
  },
  {
    id: 'plinko',
    label: 'Thả Bóng Plinko',
    tagline: 'Vật lý va chạm neon rực rỡ',
    category: 'luck',
    categoryLabel: 'May rủi',
    icon: CircleDot,
    accent: 'from-pink-400 to-rose-600',
    glow: 'shadow-[0_0_24px_rgba(244,114,182,0.25)] border-pink-400/70',
  },
  {
    id: 'bomb',
    label: 'Bom Nổ Hẹn Giờ',
    tagline: 'Chuyền bom đếm ngược nổ',
    category: 'action',
    categoryLabel: 'Hành động',
    icon: Bomb,
    accent: 'from-red-500 to-orange-600',
    glow: 'shadow-[0_0_24px_rgba(239,68,68,0.28)] border-red-400/70',
  },
  {
    id: 'meteor',
    label: 'Thiên Thạch Chọn Người',
    tagline: 'Radar quỹ đạo khóa mục tiêu',
    category: 'action',
    categoryLabel: 'Hành động',
    icon: Crosshair,
    accent: 'from-sky-400 to-indigo-600',
    glow: 'shadow-[0_0_24px_rgba(56,189,248,0.28)] border-sky-400/70',
  },
  {
    id: 'bracket',
    label: 'Đấu Trường 1v1',
    tagline: 'Loại trực tiếp đến Quán quân',
    category: 'versus',
    categoryLabel: 'Đối kháng',
    icon: Swords,
    accent: 'from-rose-500 to-amber-500',
    glow: 'shadow-[0_0_24px_rgba(244,63,94,0.28)] border-rose-400/70',
  },
  {
    id: 'dice',
    label: 'Đổ Xí Ngầu Tốc Độ',
    tagline: 'Xúc xắc neon & hiệp phụ',
    category: 'versus',
    categoryLabel: 'Đối kháng',
    icon: Dices,
    accent: 'from-cyan-400 to-violet-600',
    glow: 'shadow-[0_0_24px_rgba(129,140,248,0.28)] border-indigo-400/70',
  },
];

const CATEGORY_TABS: { id: GameCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'luck', label: 'May rủi' },
  { id: 'action', label: 'Hành động' },
  { id: 'versus', label: 'Đối kháng' },
];

const VALID_GAME_MODES: ReadonlySet<GameMode> = new Set([
  'wheel', 'flick', 'scratch', 'card', 'slot', 'plinko', 'duck', 'ufo', 'bomb', 'meteor', 'bracket', 'dice',
]);

export const RandomGamePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('game') as GameMode | null;
  const [allStudents, setAllStudents] = useState<StudentCandidate[]>([]);
  const [isCustomList, setIsCustomList] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customText, setCustomText] = useState('');

  const [gameMode, setGameMode] = useState<GameMode>(() =>
    initialMode && VALID_GAME_MODES.has(initialMode) ? initialMode : 'wheel'
  );
  const [category, setCategory] = useState<GameCategory>('all');
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<StudentCandidate | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [excludeCalled, setExcludeCalled] = useState(true);
  const [isProjectorMode, setIsProjectorMode] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const param = searchParams.get('game') as GameMode | null;
    if (param && VALID_GAME_MODES.has(param) && param !== gameMode) {
      setGameMode(param);
    }
  }, [searchParams]);

  useEffect(() => {
    const current = searchParams.get('game');
    if (current !== gameMode) {
      setSearchParams({ game: gameMode }, { replace: true });
    }
  }, [gameMode]);

  const [calledIds, setCalledIds] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('11a10_called_students');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [history, setHistory] = useState<
    { student: StudentCandidate; gameLabel: string; time: string }[]
  >([]);

  const syncStudentsFromStorage = useCallback(() => {
    const fromStorage = loadMembersFromStorage();
    if (fromStorage.length > 0) {
      const mapped: StudentCandidate[] = fromStorage.map((m: Member, idx: number) => ({
        id: m.id || String(idx + 1),
        fullName: m.fullName,
        role: m.role || 'Học sinh',
      }));
      setAllStudents(mapped);
    } else {
      setAllStudents(DEFAULT_11A10_STUDENTS);
    }
    setIsCustomList(false);
  }, []);

  useEffect(() => {
    syncStudentsFromStorage();
    const handleFocus = () => {
      if (!isCustomList) syncStudentsFromStorage();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [syncStudentsFromStorage, isCustomList]);

  useEffect(() => {
    cyberAudio.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    try {
      sessionStorage.setItem('11a10_called_students', JSON.stringify(calledIds));
    } catch {
      // ignore storage errors
    }
  }, [calledIds]);

  const activeCandidates = useMemo(() => {
    return allStudents.filter((student) => {
      if (excludeCalled && calledIds.includes(student.id)) {
        return false;
      }
      return true;
    });
  }, [allStudents, excludeCalled, calledIds]);

  const filteredGames = useMemo(() => {
    if (category === 'all') return GAME_CATALOG;
    return GAME_CATALOG.filter((g) => g.category === category);
  }, [category]);

  const currentGame = useMemo(() => {
    return GAME_CATALOG.find((g) => g.id === gameMode) || GAME_CATALOG[0];
  }, [gameMode]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      cyberAudio.enabled = next;
      if (next) {
        cyberAudio.playClick();
        toast.success('Đã bật âm thanh trò chơi');
      } else {
        toast.info('Đã tắt âm thanh');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsProjectorMode(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isProjectorMode) {
        setIsProjectorMode(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isProjectorMode]);

  const handleToggleFullscreen = useCallback(() => {
    setIsProjectorMode((prev) => {
      const next = !prev;
      if (next) {
        const target = stageRef.current || document.documentElement;
        if (!document.fullscreenElement && target.requestFullscreen) {
          target.requestFullscreen().catch(() => {
            // Fallback CSS projector overlay already handles browsers/iframes without Fullscreen API
          });
        }
        toast.info('Đã bật chế độ chiếu màn hình — nhấn ESC hoặc Thoát để quay lại');
      } else if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  const handleManualSync = useCallback(() => {
    syncStudentsFromStorage();
    toast.success('Đã đồng bộ danh sách học sinh mới nhất!');
    if (soundEnabled) cyberAudio.playClick();
  }, [syncStudentsFromStorage, soundEnabled]);

  const handleResetCalled = useCallback(() => {
    setCalledIds([]);
    setWinner(null);
    toast.success('Đã làm mới danh sách gọi, sẵn sàng cho lượt tiếp theo!');
    if (soundEnabled) cyberAudio.playClick();
  }, [soundEnabled]);

  const handleUnmarkCalled = useCallback((studentId: string) => {
    setCalledIds((prev) => prev.filter((id) => id !== studentId));
  }, []);

  const handleSelectGame = useCallback(
    (mode: GameMode) => {
      setIsSpinning(false);
      setWinner(null);
      setGameMode(mode);
      if (soundEnabled) cyberAudio.playClick();
    },
    [soundEnabled]
  );

  const handleSurpriseMe = useCallback(() => {
    const pool = GAME_CATALOG.filter((g) => g.id !== gameMode);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || GAME_CATALOG[0];
    setCategory('all');
    handleSelectGame(chosen.id);
    toast.success(`Đã chọn ngẫu nhiên: ${chosen.label}!`);
  }, [gameMode, handleSelectGame]);

  const handleSpinStart = useCallback(() => {
    if (activeCandidates.length === 0) {
      toast.error('Không còn học sinh nào khả dụng!');
      return;
    }
    setWinner(null);
    setIsSpinning(true);
  }, [activeCandidates.length]);

  const handleSpinEnd = useCallback(
    (chosenWinner: StudentCandidate) => {
      setIsSpinning(false);
      setWinner(chosenWinner);

      if (soundEnabled) cyberAudio.playFanfare();

      confetti({
        particleCount: 120,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#818cf8', '#c084fc', '#f59e0b', '#10b981'],
      });

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      setHistory((prev) => [
        { student: chosenWinner, gameLabel: currentGame.label, time: timeStr },
        ...prev.slice(0, 14),
      ]);
    },
    [soundEnabled, currentGame.label]
  );

  const handleMarkCalled = useCallback((studentId: string) => {
    setCalledIds((prev) => {
      if (prev.includes(studentId)) return prev;
      toast.success('Đã đánh dấu hoàn thành lượt!');
      return [...prev, studentId];
    });
    setWinner(null);
  }, []);

  const handleOpenCustomList = useCallback(() => {
    setCustomText(allStudents.map((s) => s.fullName).join('\n'));
    setShowCustomModal(true);
    if (soundEnabled) cyberAudio.playClick();
  }, [allStudents, soundEnabled]);

  const handleApplyCustomList = useCallback(() => {
    const names = customText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (names.length === 0) {
      toast.error('Vui lòng nhập ít nhất 1 tên học sinh!');
      return;
    }

    const custom: StudentCandidate[] = names.map((fullName, idx) => ({
      id: `custom-${idx + 1}`,
      fullName,
      role: 'Danh sách tùy chỉnh',
    }));

    setAllStudents(custom);
    setCalledIds([]);
    setWinner(null);
    setIsSpinning(false);
    setIsCustomList(true);
    setShowCustomModal(false);
    toast.success(`Đã nạp danh sách tùy chỉnh (${custom.length} bạn)!`);
  }, [customText]);

  // Phím tắt Space quay nhanh cho vòng quay / máy xèng (bỏ qua khi đang focus input/textarea/button)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || showCustomModal) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        currentGame.supportsSpace &&
        !winner &&
        !isSpinning &&
        activeCandidates.length > 0
      ) {
        e.preventDefault();
        handleSpinStart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showCustomModal,
    currentGame.supportsSpace,
    winner,
    isSpinning,
    activeCandidates.length,
    handleSpinStart,
  ]);

  const CurrentGameIcon = currentGame.icon;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-20">
      {/* ================= HEADER BANNER ================= */}
      <Card className="rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-2 max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 text-cyan-300 text-xs font-mono">
            <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
            <span>Năm học 2026 - 2027 • THPT Cát Tiên</span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold">
              12 MINI GAMES
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white flex items-center gap-2.5 flex-wrap">
            <span>Arcade Bốc Thăm 11A10</span>
            <Gamepad2 className="w-7 h-7 text-amber-400" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Sĩ số hiện tại:{' '}
            <strong className="text-cyan-400 font-semibold">
              {allStudents.length} học sinh
            </strong>
            {isCustomList && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono">
                Tùy chỉnh
              </span>
            )}{' '}
            • Chọn 1 trong 12 trò chơi tương tác để gọi tên cực cháy, không trùng lặp
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative z-10">
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleOpenCustomList}
            contentClassName="flex items-center gap-1.5 text-xs text-slate-200"
            title="Nhập danh sách tùy chỉnh cho một lượt chơi riêng"
          >
            <ListPlus className="w-3.5 h-3.5 text-violet-400" />
            <span className="hidden sm:inline">Danh sách riêng</span>
          </GlassButton>

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleManualSync}
            contentClassName="flex items-center gap-1.5 text-xs text-slate-200"
            title="Đồng bộ danh sách học sinh mới nhất từ trang Danh sách lớp"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Đồng bộ</span>
          </GlassButton>

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleToggleSound}
            contentClassName="flex items-center gap-1.5 text-xs text-slate-300"
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-red-400" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Bật âm' : 'Tắt âm'}</span>
          </GlassButton>

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleToggleFullscreen}
            contentClassName="flex items-center gap-1.5 text-xs text-slate-200"
            title="Mở chế độ chiếu màn hình lớn (máy chiếu / Tivi)"
          >
            {isProjectorMode ? (
              <Minimize2 className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span className="hidden sm:inline">
              {isProjectorMode ? 'Thoát chiếu' : 'Chiếu màn hình'}
            </span>
          </GlassButton>
        </div>
      </Card>

      {/* ================= FUTURISTIC 10-GAME SELECTOR DECK ================= */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.04] border border-white/10 overflow-x-auto max-w-full scrollbar-thin">
            {CATEGORY_TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? GAME_CATALOG.length
                  : GAME_CATALOG.filter((g) => g.category === tab.id).length;
              const isActive = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    if (soundEnabled) cyberAudio.playClick();
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-white border border-cyan-400/40 shadow'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-cyan-400/20 text-cyan-200' : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Surprise Me + Exclude Called */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-indigo-600 to-cyan-600 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-indigo-500/25 transition-all active:scale-95 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Chọn Game Ngẫu Nhiên</span>
            </button>

            <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={excludeCalled}
                  onChange={(e) => setExcludeCalled(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
                />
                <span>Loại người đã gọi ({calledIds.length})</span>
              </label>

              {calledIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetCalled}
                  className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Đặt lại
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Game Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {filteredGames.map((game) => {
            const Icon = game.icon;
            const isActive = gameMode === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => handleSelectGame(game.id)}
                className={`group relative p-3 rounded-2xl border text-left transition-all duration-200 cursor-pointer overflow-hidden ${
                  isActive
                    ? `bg-gradient-to-br from-slate-900 via-indigo-950/80 to-slate-900 ${game.glow} scale-[1.01]`
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20 hover:-translate-y-0.5'
                }`}
                data-keep-white={isActive ? 'true' : undefined}
              >
                {isActive && (
                  <div
                    className={`absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r ${game.accent}`}
                  />
                )}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${game.accent} flex items-center justify-center shadow-lg transition-transform ${
                      isActive ? 'scale-105' : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 text-white" />
                  </div>
                  <span
                    className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white/5 ${
                      isActive ? 'text-stone-300' : 'text-slate-400'
                    }`}
                  >
                    {game.categoryLabel}
                  </span>
                </div>
                <div
                  className={`text-xs font-bold leading-snug line-clamp-1 ${
                    isActive ? 'text-white' : 'text-slate-200'
                  }`}
                >
                  {game.label}
                </div>
                <div
                  className={`text-[10px] line-clamp-1 mt-0.5 ${
                    isActive ? 'text-stone-300' : 'text-slate-400'
                  }`}
                >
                  {game.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= MAIN ARENA STAGE & SIDEBAR ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Arena Stage (Col 8) */}
        <div
          ref={stageRef}
          data-keep-white="true"
          className={
            isProjectorMode
              ? 'fixed inset-0 z-[100] w-screen h-screen flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-950 overflow-y-auto text-white'
              : 'lg:col-span-8 flex flex-col items-center justify-center p-3 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-slate-900/95 via-indigo-950/40 to-slate-900/95 border border-white/10 backdrop-blur-2xl relative min-h-[440px] sm:min-h-[520px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.1)] text-white'
          }
        >
          {/* Cosmic Ambient Glow */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-indigo-600/20 via-purple-600/15 to-cyan-500/20 rounded-full blur-3xl opacity-85" />
          </div>

          {/* Stage Top HUD */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4 relative z-20">
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono text-stone-300">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                Sẵn sàng:{' '}
                <strong className="text-white">{activeCandidates.length}</strong> /{' '}
                {allStudents.length} học sinh
              </span>
            </div>

            <div className="inline-flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-stone-200 font-semibold">
                <CurrentGameIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span>{currentGame.label}</span>
              </div>
              {currentGame.supportsSpace && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-stone-300">
                  <Keyboard className="w-3 h-3" />
                  Space
                </span>
              )}
              {isProjectorMode && (
                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-stone-200 cursor-pointer transition-colors"
                  title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer transition-all ${
                  isProjectorMode
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-200'
                    : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/40 text-sky-200'
                }`}
                title={
                  isProjectorMode
                    ? 'Thoát chế độ chiếu (ESC)'
                    : 'Chiếu mini game này toàn màn hình'
                }
              >
                {isProjectorMode ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Thoát chiếu (ESC)</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Chiếu màn hình</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Game Renderer */}
          {activeCandidates.length === 0 ? (
            <div className="text-center p-8 space-y-3 relative z-10">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto opacity-50" />
              <p className="text-sm text-slate-300">
                Tất cả các bạn đã được gọi trong tiết học này!
              </p>
              <GlassButton size="sm" variant="primary" onClick={handleResetCalled}>
                Bắt đầu vòng bốc thăm mới
              </GlassButton>
            </div>
          ) : (
            <div className="relative z-10 w-full flex items-center justify-center flex-1">
              {gameMode === 'wheel' && (
                <LuckyWheelCanvas
                  candidates={activeCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleSpinStart}
                  onSpinEnd={handleSpinEnd}
                  selectedPurpose="Bốc thăm ngẫu nhiên"
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'flick' && (
                <FlickPrizeWheel331
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'scratch' && (
                <ScratchTicket320
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'card' && (
                <MysteryCardDeck
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'slot' && (
                <CyberSlotRoller
                  candidates={activeCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleSpinStart}
                  onSpinEnd={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'plinko' && (
                <PlinkoDropGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'duck' && (
                <DuckRaceGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'ufo' && (
                <UfoAbductionGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'bomb' && (
                <BombPassGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'meteor' && (
                <MeteorStrikeGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'bracket' && (
                <BracketBattleGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
              {gameMode === 'dice' && (
                <DiceRollArenaGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                  soundEnabled={soundEnabled}
                />
              )}
            </div>
          )}

          {/* ================= WINNER CELEBRATION OVERLAY ================= */}
          {winner && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-300">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] bg-gradient-to-tr from-amber-500/25 via-purple-600/20 to-indigo-500/25 rounded-full blur-3xl pointer-events-none animate-pulse" />

              <div className="w-full max-w-[90vw] sm:max-w-sm rounded-2xl sm:rounded-3xl bg-gradient-to-b from-slate-900/95 via-indigo-950/90 to-slate-900/95 border border-white/15 p-5 sm:p-7 text-center space-y-4 sm:space-y-5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_40px_rgba(245,158,11,0.2)] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-rose-400 to-indigo-400" />

                <button
                  type="button"
                  onClick={() => setWinner(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="relative mx-auto w-16 h-16 sm:w-20 sm:h-20 pt-1">
                  <div className="absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-amber-400 to-orange-500 blur-lg opacity-50 animate-pulse" />
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-amber-400 via-amber-500 to-rose-500 flex items-center justify-center text-white shadow-xl ring-4 ring-white/20">
                    <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-amber-100 drop-shadow" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-bold font-mono tracking-wider uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>CHÚC MỪNG BẠN</span>
                  </div>

                  <h2 className="text-xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-amber-100 via-white to-amber-200 bg-clip-text text-transparent pt-1">
                    {winner.fullName}
                  </h2>

                  <div className="flex items-center justify-center gap-2 pt-0.5 text-xs font-mono">
                    <span className="text-cyan-400 font-semibold">
                      {winner.role || 'Học sinh'}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400">{currentGame.label}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 pt-1">
                  <GlassButton
                    size="default"
                    variant="primary"
                    onClick={() => handleMarkCalled(winner.id)}
                    className="w-full"
                    contentClassName="flex items-center justify-center gap-2 text-sm font-semibold text-white py-1"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Đánh dấu đã hoàn thành lượt</span>
                  </GlassButton>

                  <GlassButton
                    size="default"
                    variant="secondary"
                    onClick={() => setWinner(null)}
                    className="w-full"
                    contentClassName="flex items-center justify-center gap-2 text-sm font-semibold text-slate-200 py-1"
                  >
                    <RotateCcw className="w-4 h-4 text-cyan-400" />
                    <span>Bốc bạn tiếp theo</span>
                  </GlassButton>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: History & Called List (Col 4) */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="text-white shadow-2xl rounded-3xl bg-slate-950/70 border border-white/10 backdrop-blur-2xl">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-cyan-400" />
                  <h3 className="font-bold text-sm text-white">Lịch sử lượt gọi</h3>
                </div>
                <span className="text-xs font-mono text-cyan-400">{history.length} lượt</span>
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center italic">
                  Chưa có lượt bốc thăm nào trong phiên này
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
                  {history.map((h, i) => (
                    <div
                      key={`${h.student.id}-${h.time}-${i}`}
                      className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between gap-2 text-xs hover:border-white/15 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-200 truncate">
                          {h.student.fullName}
                        </div>
                        <div className="text-[10px] text-cyan-300/75 truncate">
                          {h.gameLabel}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {h.time}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="text-white shadow-2xl rounded-3xl bg-slate-950/70 border border-white/10 backdrop-blur-2xl">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-bold text-sm text-white">Đã gọi trong tiết</h3>
                </div>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {calledIds.length} bạn
                </span>
              </div>

              {calledIds.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center italic">
                  Chưa có học sinh nào được đánh dấu đã gọi
                </p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                  {calledIds.map((id) => {
                    const student = allStudents.find((s) => s.id === id);
                    if (!student) return null;
                    return (
                      <div
                        key={id}
                        className="py-1.5 px-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-xs text-emerald-300 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium truncate">{student.fullName}</span>
                        <button
                          type="button"
                          onClick={() => handleUnmarkCalled(id)}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                          title="Hoàn tác đánh dấu"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {calledIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetCalled}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 transition-colors cursor-pointer"
                >
                  Đặt lại danh sách cho tiết sau
                </button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ================= CUSTOM LIST MODAL ================= */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/15 p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <ListPlus className="w-4 h-4 text-violet-400" />
                <span>Danh sách tùy chỉnh</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Nhập mỗi tên một dòng để tổ chức lượt bốc thăm riêng (không ghi đè danh sách lớp gốc).
            </p>

            <textarea
              rows={8}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder={'Nguyễn Văn A\nTrần Thị B\nLê Hoàng C'}
              className="w-full rounded-2xl bg-slate-950 border border-white/15 p-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/60"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  syncStudentsFromStorage();
                  setShowCustomModal(false);
                  toast.success('Đã khôi phục danh sách lớp 11A10!');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Về lớp 11A10
              </button>
              <button
                type="button"
                onClick={handleApplyCustomList}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-xs font-bold text-white cursor-pointer"
              >
                Áp dụng danh sách
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RandomGamePage;
