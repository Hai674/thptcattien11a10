import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import confetti from "canvas-confetti";
import { DEFAULT_11A10_STUDENTS, StudentCandidate } from "@/data/classDefaultStudents";
import { LuckyWheelCanvas } from "./LuckyWheelCanvas";
import { CyberSlotRoller } from "./CyberSlotRoller";
import { MysteryCardDeck } from "./MysteryCardDeck";
import { DuckRaceGame } from "./DuckRaceGame";
import { UfoAbductionGame } from "./UfoAbductionGame";
import { PlinkoDropGame } from "./PlinkoDropGame";
import { BombPassGame } from "./BombPassGame";
import { MeteorStrikeGame } from "./MeteorStrikeGame";
import { BracketBattleGame } from "./BracketBattleGame";
import { DiceRollArenaGame } from "./DiceRollArenaGame";
import { cyberAudio } from "@/utils/cyberAudio";
import {
  Disc3,
  Layers,
  Cpu,
  CircleDot,
  Flag,
  Orbit,
  Bomb,
  Crosshair,
  Swords,
  Dices,
  Volume2,
  VolumeX,
  Shuffle,
  Maximize2,
  Minimize2,
  X,
  RotateCcw,
  Crown,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

// Kiểu dữ liệu học sinh (giữ tương thích ngược)
export interface Student extends StudentCandidate {}

export interface RandomStudentPickerProps {
  isOpen: boolean;
  onClose: () => void;
  studentsList?: Student[];
}

export type PickerGameMode =
  | "wheel"
  | "card"
  | "slot"
  | "plinko"
  | "duck"
  | "ufo"
  | "bomb"
  | "meteor"
  | "bracket"
  | "dice";

type GameCategory = "all" | "luck" | "action" | "versus";

interface GameMeta {
  id: PickerGameMode;
  label: string;
  tagline: string;
  category: Exclude<GameCategory, "all">;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const PICKER_GAMES: GameMeta[] = [
  {
    id: "wheel",
    label: "Vòng Quay Kỳ Diệu",
    tagline: "Quay tròn kịch tính",
    category: "luck",
    icon: Disc3,
    accent: "from-cyan-400 to-blue-500",
  },
  {
    id: "card",
    label: "Lật Bài Bí Ẩn",
    tagline: "Xáo & chọn lá bài",
    category: "luck",
    icon: Layers,
    accent: "from-violet-400 to-fuchsia-500",
  },
  {
    id: "slot",
    label: "Máy Xèng Số Cyber",
    tagline: "Cuộn số tốc độ cao",
    category: "luck",
    icon: Cpu,
    accent: "from-amber-400 to-orange-500",
  },
  {
    id: "plinko",
    label: "Thả Bóng Plinko",
    tagline: "Vật lý nảy neon",
    category: "luck",
    icon: CircleDot,
    accent: "from-pink-400 to-rose-500",
  },
  {
    id: "duck",
    label: "Đua Vịt Đại Chiến",
    tagline: "Bứt tốc về đích",
    category: "action",
    icon: Flag,
    accent: "from-yellow-400 to-amber-500",
  },
  {
    id: "ufo",
    label: "UFO Bắt Cóc",
    tagline: "Đĩa bay chiếu tia",
    category: "action",
    icon: Orbit,
    accent: "from-emerald-400 to-teal-500",
  },
  {
    id: "bomb",
    label: "Bom Nổ Hẹn Giờ",
    tagline: "Truyền bom hồi hộp",
    category: "action",
    icon: Bomb,
    accent: "from-red-400 to-orange-600",
  },
  {
    id: "meteor",
    label: "Thiên Thạch Chọn Người",
    tagline: "Radar khóa mục tiêu",
    category: "action",
    icon: Crosshair,
    accent: "from-sky-400 to-indigo-500",
  },
  {
    id: "bracket",
    label: "Đấu Trường 1v1",
    tagline: "Loại trực tiếp",
    category: "versus",
    icon: Swords,
    accent: "from-rose-400 to-amber-500",
  },
  {
    id: "dice",
    label: "Đổ Xí Ngầu Tốc Độ",
    tagline: "Hiệp phụ khi hòa",
    category: "versus",
    icon: Dices,
    accent: "from-cyan-400 to-violet-500",
  },
];

const CATEGORIES: { id: GameCategory; label: string }[] = [
  { id: "all", label: "Tất cả (10)" },
  { id: "luck", label: "May rủi" },
  { id: "action", label: "Hành động" },
  { id: "versus", label: "Đối kháng" },
];

// ==========================================
// POPUP VINH DANH HỌC SINH CHIẾN THẮNG
// ==========================================
interface WinnerModalProps {
  winner: Student | null;
  onClose: () => void;
  onConfirmCalled: (id: string) => void;
}

const WinnerModal: React.FC<WinnerModalProps> = ({ winner, onClose, onConfirmCalled }) => {
  if (!winner) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
      <div className="w-full max-w-[92vw] sm:max-w-sm rounded-2xl sm:rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950/90 to-slate-900 border border-amber-400/40 p-5 sm:p-6 text-center space-y-4 shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(245,158,11,0.2)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-rose-400 to-cyan-400" />
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center shadow-lg ring-4 ring-white/15">
          <Crown className="w-8 h-8 text-white drop-shadow" />
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest font-mono inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            CHÚC MỪNG BẠN
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-white pt-1">{winner.fullName}</h3>
          <p className="text-xs text-cyan-300/90 font-mono">{winner.role || "Học sinh 11A10"}</p>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs cursor-pointer active:scale-95 transition-all"
          >
            Bốc tiếp
          </button>
          <button
            type="button"
            onClick={() => onConfirmCalled(winner.id)}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-bold text-xs cursor-pointer shadow-md active:scale-95 inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đã gọi</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MODAL BỐC THĂM 11A10 TỔNG HỢP (10 MINI GAMES)
// ==========================================
export const RandomStudentPicker: React.FC<RandomStudentPickerProps> = ({
  isOpen,
  onClose,
  studentsList = DEFAULT_11A10_STUDENTS,
}) => {
  const [activeTab, setActiveTab] = useState<PickerGameMode>("wheel");
  const [category, setCategory] = useState<GameCategory>("all");
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Student | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [avoidRepeat, setAvoidRepeat] = useState(true);
  const [isProjectorMode, setIsProjectorMode] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const [calledIds, setCalledIds] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem("11a10_called_students");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    cyberAudio.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    try {
      sessionStorage.setItem("11a10_called_students", JSON.stringify(calledIds));
    } catch {
      // ignore storage errors
    }
  }, [calledIds]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsProjectorMode(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isProjectorMode) {
        setIsProjectorMode(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isProjectorMode]);

  const handleToggleProjector = useCallback(() => {
    setIsProjectorMode((prev) => {
      const next = !prev;
      if (next) {
        const target = stageRef.current || document.documentElement;
        if (!document.fullscreenElement && target.requestFullscreen) {
          target.requestFullscreen().catch(() => {});
        }
      } else if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  const actualList = useMemo(() => {
    return studentsList && studentsList.length > 0 ? studentsList : DEFAULT_11A10_STUDENTS;
  }, [studentsList]);

  const availableCandidates = useMemo(() => {
    return actualList.filter((st) => !(avoidRepeat && calledIds.includes(st.id)));
  }, [actualList, avoidRepeat, calledIds]);

  const filteredGames = useMemo(() => {
    if (category === "all") return PICKER_GAMES;
    return PICKER_GAMES.filter((g) => g.category === category);
  }, [category]);

  const handleSelectMode = useCallback((mode: PickerGameMode) => {
    setIsSpinning(false);
    setWinner(null);
    setActiveTab(mode);
    if (soundEnabled) cyberAudio.playClick();
  }, [soundEnabled]);

  const handleSurpriseMe = useCallback(() => {
    const pool = PICKER_GAMES.filter((g) => g.id !== activeTab);
    const picked = pool[Math.floor(Math.random() * pool.length)] || PICKER_GAMES[0];
    setCategory("all");
    handleSelectMode(picked.id);
  }, [activeTab, handleSelectMode]);

  const handleStartSpin = useCallback(() => {
    if (availableCandidates.length === 0) return;
    setWinner(null);
    setIsSpinning(true);
  }, [availableCandidates.length]);

  const handleEndSpin = useCallback(
    (win: Student) => {
      setIsSpinning(false);
      setWinner(win);
      if (soundEnabled) cyberAudio.playFanfare();
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#38bdf8", "#818cf8", "#c084fc", "#f59e0b", "#10b981"],
      });
    },
    [soundEnabled]
  );

  const handleConfirmCalled = useCallback((id: string) => {
    setCalledIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setWinner(null);
  }, []);

  const handleResetCalled = useCallback(() => {
    setCalledIds([]);
    setWinner(null);
    if (soundEnabled) cyberAudio.playClick();
  }, [soundEnabled]);

  // Phím Space để quay nhanh (chỉ khi modal mở và không focus input/button)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((activeTab === "wheel" || activeTab === "slot") && !winner && !isSpinning && availableCandidates.length > 0) {
        e.preventDefault();
        handleStartSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activeTab, winner, isSpinning, availableCandidates.length, handleStartSpin]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl max-h-[96vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-white/10 p-3.5 sm:p-6 space-y-3.5 sm:space-y-4 shadow-2xl my-auto">
        {/* Top Controls */}
        <div className="flex items-start justify-between gap-3">
          <div className="text-left">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-400">
              <Sparkles className="w-3 h-3" />
              <span>11A10 Futuristic Arcade • 10 Mini Games</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
              Chọn Ngẫu Nhiên Học Sinh
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                cyberAudio.enabled = next;
                if (next) cyberAudio.playClick();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center cursor-pointer"
              title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-rose-400" />
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleProjector}
              className="px-2.5 h-8 sm:h-9 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title={isProjectorMode ? "Thoát chế độ chiếu (ESC)" : "Chiếu toàn màn hình"}
            >
              {isProjectorMode ? (
                <Minimize2 className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
              )}
              <span className="hidden sm:inline">{isProjectorMode ? "Thoát" : "Chiếu"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filters + Surprise Me */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto max-w-full scrollbar-thin">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  if (soundEnabled) cyberAudio.playClick();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                  category === cat.id
                    ? "bg-white/15 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSurpriseMe}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-500/25 via-indigo-500/25 to-cyan-500/25 hover:from-fuchsia-500/35 hover:to-cyan-500/35 border border-cyan-400/30 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Chọn Game Ngẫu Nhiên</span>
          </button>
        </div>

        {/* 10-Game Selector Deck */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
          {filteredGames.map((game) => {
            const Icon = game.icon;
            const isActive = activeTab === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => handleSelectMode(game.id)}
                className={`group p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? "bg-gradient-to-br from-indigo-950/90 to-slate-900 border-cyan-400/60 shadow-[0_0_16px_rgba(34,211,238,0.22)]"
                    : "bg-white/[0.025] border-white/10 hover:bg-white/[0.06] hover:border-white/20"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg bg-gradient-to-tr ${game.accent} flex items-center justify-center shrink-0 ${
                    isActive ? "scale-105 shadow-md" : "opacity-80 group-hover:opacity-100"
                  } transition-all`}
                >
                  <Icon className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-[11px] font-bold truncate leading-tight ${
                      isActive ? "text-white" : "text-slate-200"
                    }`}
                  >
                    {game.label}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate">{game.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Config Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/5 text-[11px]">
          <div className="text-slate-300 font-mono">
            Sẵn sàng: <strong className="text-cyan-300">{availableCandidates.length}</strong> /{" "}
            {actualList.length} học sinh
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 select-none">
              <input
                type="checkbox"
                checked={avoidRepeat}
                onChange={(e) => setAvoidRepeat(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900"
              />
              <span>Tránh gọi trùng ({calledIds.length})</span>
            </label>
            {calledIds.length > 0 && (
              <button
                type="button"
                onClick={handleResetCalled}
                className="text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer font-bold"
              >
                <RotateCcw className="w-3 h-3" />
                Đặt lại
              </button>
            )}
          </div>
        </div>

        {/* Active Game Stage */}
        <div
          ref={stageRef}
          className={
            isProjectorMode
              ? "fixed inset-0 z-[120] w-screen h-screen bg-slate-950 p-4 sm:p-8 flex flex-col items-center justify-center overflow-y-auto"
              : "p-2 sm:p-4 rounded-2xl bg-slate-950/60 border border-white/10 min-h-[320px] flex flex-col items-center justify-center relative"
          }
        >
          {isProjectorMode && (
            <div className="w-full max-w-6xl flex items-center justify-between gap-2 mb-4 relative z-20">
              <div className="text-xs sm:text-sm font-bold text-slate-200 font-mono">
                {PICKER_GAMES.find((g) => g.id === activeTab)?.label} • {availableCandidates.length} học sinh
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    cyberAudio.enabled = next;
                    if (next) cyberAudio.playClick();
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 cursor-pointer"
                  title={soundEnabled ? "Tắt âm" : "Bật âm"}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleToggleProjector}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thoát chiếu (ESC)</span>
                </button>
              </div>
            </div>
          )}
          {availableCandidates.length === 0 ? (
            <div className="text-center p-6 space-y-3">
              <Crown className="w-10 h-10 text-amber-400/60 mx-auto" />
              <p className="text-sm text-slate-300">
                Tất cả học sinh đã được gọi trong tiết học này!
              </p>
              <button
                type="button"
                onClick={handleResetCalled}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold cursor-pointer"
              >
                Bắt đầu vòng mới
              </button>
            </div>
          ) : (
            <div className="w-full flex items-center justify-center">
              {activeTab === "wheel" && (
                <LuckyWheelCanvas
                  candidates={availableCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleStartSpin}
                  onSpinEnd={handleEndSpin}
                  selectedPurpose="Bốc thăm ngẫu nhiên"
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "card" && (
                <MysteryCardDeck
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "slot" && (
                <CyberSlotRoller
                  candidates={availableCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleStartSpin}
                  onSpinEnd={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "plinko" && (
                <PlinkoDropGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "duck" && (
                <DuckRaceGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "ufo" && (
                <UfoAbductionGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "bomb" && (
                <BombPassGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "meteor" && (
                <MeteorStrikeGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "bracket" && (
                <BracketBattleGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
              {activeTab === "dice" && (
                <DiceRollArenaGame
                  candidates={availableCandidates}
                  onSelectWinner={handleEndSpin}
                  soundEnabled={soundEnabled}
                />
              )}
            </div>
          )}
        </div>

        <WinnerModal
          winner={winner}
          onClose={() => setWinner(null)}
          onConfirmCalled={handleConfirmCalled}
        />
      </div>
    </div>
  );
};

export default RandomStudentPicker;
