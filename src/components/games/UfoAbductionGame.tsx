import React, { useEffect, useRef, useState, useCallback } from "react";
import confetti from "canvas-confetti";
import { cyberAudio } from "@/utils/cyberAudio";
import {
  Maximize2,
  RotateCcw,
  Volume2,
  VolumeX,
  Users,
  HelpCircle,
  Settings,
  Mic,
  MicOff,
  X,
  Sparkles,
} from "lucide-react";

export interface UfoStudent {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

interface UfoAbductionGameProps {
  candidates: UfoStudent[];
  onSelectWinner?: (winner: UfoStudent) => void;
  onSelectWinners?: (winners: UfoStudent[]) => void;
  className?: string;
  soundEnabled?: boolean;
}

const SPOTS = [
  [7, 50], [18, 53], [29, 49], [41, 52], [53, 49], [65, 53], [77, 50], [89, 53], [96, 50],
  [5, 65], [15, 68], [26, 63], [37, 69], [48, 64], [59, 69], [70, 64], [81, 68], [92, 65],
  [9, 80], [20, 84], [31, 79], [43, 85], [54, 80], [66, 85], [77, 80], [88, 84],
  [5, 93], [16, 95], [27, 92], [39, 96], [50, 92], [62, 95], [73, 92], [84, 96], [94, 93],
] as const;

const SKIN_TONES = ["#f5cbb0", "#e6b08e", "#d4956e", "#f7d7be"];
const HAIR_COLORS = ["#222630", "#3d2c24", "#4d3629", "#1d1f26"];
const BACKPACK_COLORS = ["#3b7a57", "#d97742", "#4a6fa5", "#c85566", "#7c5cbf", "#2f8f83"];

const IDLE_BUBBLES = [
  "Đám mây kia giống chiếc bánh.",
  "Chơi nối chữ với tớ không?",
  "Cậu biết làm bánh mì kẹp không?",
  "Hôm nay thầy cô hỏi bài gì nhỉ?",
  "Tuyết rơi đẹp quá đi mất!",
  "Đừng hút tớ nha UFO ơi!",
  "Cà phê sữa đá hay trà sữa?",
  "Chúc cả lớp 11A10 may mắn!",
];

const PANIC_BUBBLES = [
  "Ai giữ giùm cái cặp với!",
  "Ơ kìa, chân tớ rời mặt đất rồi!",
  "Đừng chọn tớ mà UFO!",
  "Cứu tớ với các bạn ơi!",
];

const CHOSEN_BUBBLES = [
  "Mong là câu dễ một chút!",
  "Thôi xong, tới lượt mình rồi!",
  "11A10 cổ vũ cho mình nhé!",
];

type GamePhase = "idle" | "approaching" | "scanning" | "abducting" | "result";

// Dùng chung cyberAudio singleton để không rò rỉ AudioContext
function playUfoTone(type: "signal" | "beam" | "siren" | "caught", enabled: boolean) {
  if (!enabled) return;
  if (type === "signal") cyberAudio.playUfoBeam();
  else if (type === "beam") cyberAudio.playUfoBeam();
  else if (type === "siren") cyberAudio.playSirenAlert();
  else if (type === "caught") cyberAudio.playWin();
}

export const UfoAbductionGame: React.FC<UfoAbductionGameProps> = ({
  candidates,
  onSelectWinner,
  onSelectWinners,
  className = "",
  soundEnabled: soundEnabledProp,
}) => {
  const [absentIds, setAbsentIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [callCount, setCallCount] = useState<number>(1);
  const [pickedWinners, setPickedWinners] = useState<UfoStudent[]>([]);
  const [currentTarget, setCurrentTarget] = useState<UfoStudent | null>(null);
  const [ufoX, setUfoX] = useState<number>(50);
  const [liftProgress, setLiftProgress] = useState<number>(0);
  const [idleBubble, setIdleBubble] = useState<{ index: number; text: string } | null>(null);

  // Cài đặt âm thanh & tốc độ giống trang gốc
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEnabledProp ?? true);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [sirenEnabled, setSirenEnabled] = useState<boolean>(false);
  const [autoReadResult, setAutoReadResult] = useState<boolean>(true);
  const [suspenseRounds, setSuspenseRounds] = useState<1 | 2 | 3>(2);
  const [durationPreset, setDurationPreset] = useState<"fast" | "medium" | "long">("medium");
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);
  const rafsRef = useRef<number[]>([]);
  const isStartingRef = useRef<boolean>(false);
  const candidatesRef = useRef<UfoStudent[]>(candidates);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const onSelectWinnersRef = useRef(onSelectWinners);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  const autoReadResultRef = useRef<boolean>(autoReadResult);

  useEffect(() => {
    if (soundEnabledProp !== undefined) {
      setSoundEnabled(soundEnabledProp);
    }
  }, [soundEnabledProp]);

  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    onSelectWinnersRef.current = onSelectWinners;
  }, [onSelectWinners]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    autoReadResultRef.current = autoReadResult;
  }, [autoReadResult]);

  const available = candidates.filter((s) => !absentIds.includes(s.id));
  const maxCallCount = Math.max(1, Math.min(10, available.length));

  // Đồng bộ absentIds & callCount khi danh sách candidates thay đổi
  useEffect(() => {
    setAbsentIds((prev) => prev.filter((id) => candidates.some((c) => c.id === id)));
  }, [candidates]);

  const speakVietnamese = useCallback((text: string) => {
    if (!voiceEnabledRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "vi-VN";
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    } catch {
      // Bỏ qua nếu không hỗ trợ giọng đọc
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    rafsRef.current.forEach((id) => cancelAnimationFrame(id));
    timersRef.current = [];
    rafsRef.current = [];
    isStartingRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };
  }, [clearAllTimers]);

  // Bóng thoại ngẫu nhiên khi đang ở trạng thái chờ
  useEffect(() => {
    if (phase !== "idle" || candidates.length === 0) {
      setIdleBubble(null);
      return;
    }
    const id = window.setInterval(() => {
      const idx = Math.floor(Math.random() * candidates.length);
      const text = IDLE_BUBBLES[Math.floor(Math.random() * IDLE_BUBBLES.length)];
      setIdleBubble({ index: idx, text });
    }, 3200);
    return () => window.clearInterval(id);
  }, [phase, candidates.length]);

  const reset = useCallback(() => {
    clearAllTimers();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setPhase("idle");
    setCurrentTarget(null);
    setPickedWinners([]);
    setLiftProgress(0);
    setUfoX(50);
  }, [clearAllTimers]);

  // Reset nếu danh sách candidates trở nên rỗng khi đang chơi
  useEffect(() => {
    if (candidates.length === 0 && phase !== "idle") {
      reset();
    }
  }, [candidates.length, phase, reset]);

  const runSingleAbduction = useCallback(
    (
      pool: UfoStudent[],
      alreadyPicked: UfoStudent[],
      totalToPick: number,
      isFirstRound: boolean
    ) => {
      if (pool.length === 0) {
        setPhase("result");
        return;
      }

      const chosenIndex = Math.floor(Math.random() * pool.length);
      const chosen = pool[chosenIndex];
      const currentList = candidatesRef.current;
      const spotIndex = currentList.findIndex((c) => c.id === chosen.id);
      const targetSpot = SPOTS[(spotIndex >= 0 ? spotIndex : 0) % SPOTS.length];
      const targetX = targetSpot[0];

      const scanDurationMs = Math.max(
        900,
        (durationPreset === "fast" ? 1800 : durationPreset === "long" ? 4600 : 3000) *
          (isFirstRound ? suspenseRounds * 0.6 : 0.75)
      );
      const liftDurationMs = 1250;

      setCurrentTarget(chosen);
      setLiftProgress(0);
      setPhase("scanning");
      playUfoTone("beam", soundEnabledRef.current);

      const scanStart = performance.now();
      const scanStep = (now: number) => {
        const elapsed = now - scanStart;
        const t = Math.min(1, elapsed / scanDurationMs);
        const sweep = Math.sin(t * Math.PI * (suspenseRounds + 0.5)) * (1 - t) * 32;
        const posX = Math.max(10, Math.min(90, 50 * (1 - t) + targetX * t + sweep));
        setUfoX(posX);

        if (t < 1) {
          const rafId = requestAnimationFrame(scanStep);
          rafsRef.current.push(rafId);
        } else {
          setUfoX(targetX);
          setPhase("abducting");
          playUfoTone("beam", soundEnabledRef.current);

          const liftStart = performance.now();
          const liftStep = (liftNow: number) => {
            const liftT = Math.min(1, (liftNow - liftStart) / liftDurationMs);
            setLiftProgress(liftT * 100);

            if (liftT < 1) {
              const rafId = requestAnimationFrame(liftStep);
              rafsRef.current.push(rafId);
            } else {
              const nextPicked = [...alreadyPicked, chosen];
              setPickedWinners(nextPicked);
              playUfoTone("caught", soundEnabledRef.current);
              if (!onSelectWinnersRef.current) {
                onSelectWinnerRef.current?.(chosen);
              }

              if (nextPicked.length < totalToPick && pool.length > 1) {
                const remainingPool = pool.filter((s) => s.id !== chosen.id);
                const nextTimer = window.setTimeout(() => {
                  runSingleAbduction(remainingPool, nextPicked, totalToPick, false);
                }, 700);
                timersRef.current.push(nextTimer);
              } else {
                const doneTimer = window.setTimeout(() => {
                  setPhase("result");
                  onSelectWinnersRef.current?.(nextPicked);
                  try {
                    void confetti({
                      particleCount: 95,
                      spread: 75,
                      origin: { y: 0.55 },
                    });
                  } catch {}
                  if (autoReadResultRef.current) {
                    const names = nextPicked.map((w) => w.fullName).join(", ");
                    speakVietnamese(`Chúc mừng ${names}`);
                  }
                }, 450);
                timersRef.current.push(doneTimer);
              }
            }
          };
          const liftRafId = requestAnimationFrame(liftStep);
          rafsRef.current.push(liftRafId);
        }
      };
      const scanRafId = requestAnimationFrame(scanStep);
      rafsRef.current.push(scanRafId);
    },
    [durationPreset, suspenseRounds, speakVietnamese]
  );

  const start = useCallback(() => {
    if (phase !== "idle" || available.length === 0 || isStartingRef.current) return;
    clearAllTimers();
    isStartingRef.current = true;
    const safeCount = Math.min(callCount, maxCallCount);
    setPickedWinners([]);
    setCurrentTarget(null);
    setLiftProgress(0);
    setUfoX(50);
    setPhase("approaching");
    playUfoTone("signal", soundEnabledRef.current);
    if (sirenEnabled) {
      playUfoTone("siren", soundEnabledRef.current);
    }

    const approachTimer = window.setTimeout(() => {
      isStartingRef.current = false;
      runSingleAbduction(available, [], safeCount, true);
    }, 1350);
    timersRef.current.push(approachTimer);
  }, [phase, available, callCount, maxCallCount, clearAllTimers, sirenEnabled, runSingleAbduction]);

  // Hỗ trợ phím tắt SPACE giống trang gốc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        e.preventDefault();
        if (phase === "idle") start();
        else if (phase === "result") reset();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, start, reset]);

  const toggleFullscreen = () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current.requestFullscreen?.();
  };

  const statusText =
    phase === "idle"
      ? "Lớp 11A10 đã sẵn sàng. Chờ UFO thôi!"
      : phase === "approaching"
      ? "Tàu UFO đang đến..."
      : phase === "scanning"
      ? "Bạn nào sắp tuột tay đây..."
      : phase === "abducting"
      ? `Đã tìm thấy ${currentTarget?.fullName || ""}!`
      : "Phù... chuyến này thoát rồi! Ai sẽ là người tiếp theo?";

  const latestWinner = pickedWinners[pickedWinners.length - 1] || currentTarget;

  return (
    <div
      className={`mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-[#dfe4d3] bg-[#f7f7ee] text-[#37523f] shadow-2xl ${className}`}
    >
      <style>{`
        @keyframes ufo-snow-fall {
          from { transform: translateY(-30px); }
          to { transform: translateY(1150px); }
        }
        @keyframes ufo-hover {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -8px); }
        }
        @keyframes ufo-beam-pulse {
          0%, 100% { opacity: 0.72; }
          50% { opacity: 0.45; }
        }
        @keyframes ufo-walk {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes ufo-sleigh-fly {
          from { transform: translateX(-180px) translateY(12px); opacity: 0.9; }
          to { transform: translateX(1080px) translateY(-18px); opacity: 0.95; }
        }
        @keyframes ufo-drop-panel {
          from { transform: translate(-50%, -115%); opacity: 0; }
          to { transform: translate(-50%, 0%); opacity: 1; }
        }
        .ufo-snow { animation: ufo-snow-fall linear infinite; }
        .ufo-student-node {
          transition: left 0.45s ease, top 0.45s cubic-bezier(.3, .8, .3, 1), transform 0.35s ease, opacity 0.35s ease;
        }
        .ufo-craft {
          transition: left 0.08s linear, top 0.6s cubic-bezier(.16, 1, .3, 1);
        }
      `}</style>

      {/* ================= HEADER BAR (TRẮNG KEM + XANH LÁ) ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e6d8] bg-[#f7f7ee] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-black tracking-wide text-[#2d5a3f]">
            <span className="text-2xl">🛸</span>
            <span className="text-base sm:text-lg">UFO GỌI TÊN</span>
          </div>
          <span className="rounded-xl border border-[#d6dfc9] bg-white px-2.5 py-1 text-xs font-bold text-[#42634b]">
            🇻🇳 VI
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-[#c9dec9] bg-[#e9f4ea] px-3 py-1.5 text-xs font-extrabold text-[#2b6341]">
            Lớp 11A10 • {available.length}/{candidates.length} bạn
          </span>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6dfc9] bg-white px-3 py-1.5 text-xs font-bold text-[#3f5f49] hover:bg-[#eef4ea] transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </div>

      {/* ================= SÂN CHƠI CHÍNH: PHỐ TUYẾT ĐÊM NOEL ================= */}
      <div
        ref={stageRef}
        className="relative isolate h-[min(74vh,780px)] min-h-[560px] overflow-hidden bg-[#17264d] select-none"
      >
        {/* Background Phố Tuyết Đêm Noel */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 900 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ufo-night-sky" x2="0" y2="1">
              <stop stopColor="#122147" />
              <stop offset=".58" stopColor="#425882" />
              <stop offset="1" stopColor="#8fa0ad" />
            </linearGradient>
            <linearGradient id="ufo-wall" x2="0" y2="1">
              <stop stopColor="#ece0ce" />
              <stop offset="1" stopColor="#c7b8a3" />
            </linearGradient>
            <linearGradient id="ufo-road" x2="0" y2="1">
              <stop stopColor="#6b737b" />
              <stop offset="1" stopColor="#3c4550" />
            </linearGradient>
            <radialGradient id="ufo-win">
              <stop stopColor="#fff0ad" />
              <stop offset="1" stopColor="#e5a246" />
            </radialGradient>
          </defs>

          <rect width="900" height="1000" fill="url(#ufo-night-sky)" />

          {/* Trăng tròn */}
          <circle cx="775" cy="115" r="46" fill="#fff7d6" opacity="0.92" />
          <circle cx="775" cy="115" r="64" fill="#fff7d6" opacity="0.16" />

          {/* Các ngôi sao */}
          {Array.from({ length: 65 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 131 + 29) % 900}
              cy={(i * 79 + 19) % 340}
              r={i % 5 === 0 ? 2.6 : 1.5}
              fill="#ffffff"
              opacity={i % 3 === 0 ? "0.85" : "0.45"}
            />
          ))}

          {/* Cỗ xe tuần lộc bay ngang khi tàu UFO sắp đến */}
          {phase === "approaching" && (
            <g style={{ animation: "ufo-sleigh-fly 2.4s linear forwards" }}>
              <path d="M10 90 Q35 76 62 90 L72 82 L82 92 Z" fill="#8b2c3b" />
              <circle cx="96" cy="84" r="5" fill="#d9b382" />
              <circle cx="116" cy="81" r="5" fill="#d9b382" />
              <circle cx="136" cy="84" r="5" fill="#e04f4f" />
              <path d="M62 88 L134 84" stroke="#f6d887" strokeWidth="2" />
            </g>
          )}

          {/* Núi tuyết xa */}
          <path d="M0 390 120 315 230 375 340 298 460 380 580 308 710 375 830 305 900 355V520H0Z" fill="#2e4066" opacity="0.85" />
          <path d="M0 460 150 375 260 428 380 355 510 435 660 360 790 430 900 375V580H0Z" fill="#465b80" opacity="0.78" />

          {/* Hai dãy nhà hai bên: TIỆM BÁNH & TIỆM SỬA */}
          <rect x="0" y="510" width="150" height="320" fill="#d5c6b3" />
          <path d="M0 510 150 455 150 515 0 565Z" fill="#7d2438" />
          <rect x="22" y="610" width="106" height="34" rx="5" fill="#2c5f48" stroke="#f2e6d0" strokeWidth="3" />
          <text x="75" y="632" textAnchor="middle" fill="#fff7e2" fontSize="14" fontWeight="800">TIỆM BÁNH</text>

          <rect x="750" y="515" width="150" height="315" fill="#cbbca8" />
          <path d="M750 458 900 515 900 570 750 515Z" fill="#7a2538" />
          <rect x="772" y="612" width="106" height="34" rx="5" fill="#3b5478" stroke="#f2e6d0" strokeWidth="3" />
          <text x="825" y="634" textAnchor="middle" fill="#fff7e2" fontSize="14" fontWeight="800">TIỆM SỬA</text>

          {/* Tòa nhà trung tâm */}
          <path d="M145 450 450 348 755 450V840H145Z" fill="url(#ufo-wall)" stroke="#ded2bf" strokeWidth="8" />
          <path d="m118 456 332-128 332 128-16 24-316-112-316 112Z" fill="#6f2439" stroke="#e4eaed" strokeWidth="10" strokeLinejoin="round" />
          <rect x="406" y="388" width="88" height="86" rx="8" fill="url(#ufo-win)" stroke="#755a4b" strokeWidth="7" />
          <path d="M450 392v78m-40-39h80" stroke="#755a4b" strokeWidth="6" />

          {[195, 295, 605, 705].map((x) => (
            <g key={x}>
              <rect x={x} y="535" width="68" height="94" rx="6" fill="url(#ufo-win)" stroke="#6c5147" strokeWidth="6" />
              <path d={`M${x + 34} 540v84m-30-42h60`} stroke="#755a4b" strokeWidth="5" />
            </g>
          ))}

          {/* Biển hiệu Giáng Sinh */}
          <rect x="275" y="655" width="350" height="82" rx="8" fill="#81283d" stroke="#efe4d2" strokeWidth="6" />
          <text x="450" y="696" textAnchor="middle" fill="#f7eddf" fontSize="30" fontWeight="800">GIÁNG SINH AN LÀNH</text>
          <text x="450" y="722" textAnchor="middle" fill="#e9dacb" fontSize="13" fontWeight="700">PHỐ TUYẾT ĐÊM NOEL • 11A10</text>

          {/* Dây đèn trang trí */}
          <path d="M135 492 Q450 538 765 492" fill="none" stroke="#2d5a50" strokeWidth="7" />
          {Array.from({ length: 19 }, (_, i) => (
            <circle
              key={i}
              cx={145 + i * 34}
              cy={500 + Math.sin((i / 18) * Math.PI) * 28}
              r="4.8"
              fill={["#f9d667", "#e05b58", "#79c8df", "#f7f1cf"][i % 4]}
            />
          ))}

          {/* Vỉa hè & Đường phố */}
          <rect x="0" y="765" width="900" height="50" fill="#b8b5aa" />
          <path d="M0 815H900V1000H0Z" fill="url(#ufo-road)" />
          <path d="M0 822H900" stroke="#e4e0d5" strokeWidth="5" opacity="0.65" />
          <path d="M40 905H860" stroke="#f1ecdf" strokeWidth="4" strokeDasharray="34 26" opacity="0.55" />

          {/* Trạm XE BUÝT bên phải */}
          <rect x="650" y="742" width="110" height="58" rx="6" fill="#2c4e6b" opacity="0.85" stroke="#d9e5ed" strokeWidth="3" />
          <text x="705" y="762" textAnchor="middle" fill="#ffe694" fontSize="12" fontWeight="800">XE BUÝT</text>
          <rect x="665" y="786" width="80" height="10" rx="3" fill="#c79b5c" />

          {/* Cây thông Noel hai bên */}
          {[225, 610].map((x) => (
            <g key={x}>
              <path d={`M${x} 740 ${x - 32} 802h64Z`} fill="#196453" />
              <path d={`M${x} 762 ${x - 24} 810h48Z`} fill="#217860" />
              <circle cx={x} cy="756" r="4.5" fill="#f3d16b" />
              <circle cx={x - 14} cy="784" r="3.5" fill="#cf4c59" />
              <circle cx={x + 15} cy="788" r="3.5" fill="#f3d16b" />
            </g>
          ))}
        </svg>

        {/* Tuyết rơi */}
        <div className="pointer-events-none absolute inset-0">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              className="ufo-snow absolute h-1.5 w-1.5 rounded-full bg-white/80"
              style={{
                left: `${(i * 37 + 8) % 100}%`,
                top: `${(i * 43) % 85}%`,
                animationDuration: `${5 + (i % 6)}s`,
                animationDelay: `${-(i % 8)}s`,
              }}
            />
          ))}
        </div>

        {/* Thanh trạng thái nổi (giữa trên) */}
        <div
          className={`absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-full border px-5 py-2.5 shadow-xl backdrop-blur-md transition-colors duration-300 ${
            phase === "approaching" || phase === "scanning" || phase === "abducting"
              ? "border-emerald-300/60 bg-[#2d7a53]/90 text-white"
              : "border-white/80 bg-[#f9faef]/92 text-[#3a5540]"
          }`}
        >
          <span className="text-xs font-extrabold sm:text-sm whitespace-nowrap">
            ✦ {statusText}
          </span>
          <span className="rounded-full bg-[#367c56] px-3 py-0.5 text-xs font-extrabold text-white shadow-sm">
            {available.length} người
          </span>
          <span className="hidden items-center gap-1 text-xs font-bold opacity-80 sm:inline-flex">
            <Users className="h-3.5 w-3.5" /> 11A10
          </span>
        </div>

        {/* Luồng ánh sáng xanh ngọc hút lên UFO */}
        {(phase === "scanning" || phase === "abducting") && (
          <div
            className="pointer-events-none absolute top-[19%] z-20 h-[66%] w-[28%] -translate-x-1/2 origin-top"
            style={{
              left: `${ufoX}%`,
              background:
                "linear-gradient(180deg, rgba(110, 245, 215, 0.72), rgba(145, 240, 255, 0.2) 78%, transparent)",
              clipPath: "polygon(36% 0, 64% 0, 100% 100%, 0 100%)",
              animation: "ufo-beam-pulse 1s ease-in-out infinite",
            }}
          />
        )}

        {/* Chiếc UFO 2D trắng bạc + sinh vật xanh trong vòm kính + bộ đếm 0/1 */}
        <div
          className="ufo-craft pointer-events-none absolute z-30"
          style={{
            left: `${ufoX}%`,
            top: phase === "idle" ? "-110px" : "10%",
            animation: phase !== "idle" ? "ufo-hover 2s ease-in-out infinite" : undefined,
          }}
        >
          <div className="relative flex flex-col items-center">
            {phase !== "idle" && (
              <span className="mb-1 rounded-full border border-emerald-300/60 bg-[#132620]/85 px-2.5 py-0.5 text-[11px] font-black text-emerald-200 shadow">
                {pickedWinners.length} / {Math.max(1, Math.min(callCount, available.length || 1))}
              </span>
            )}
            <svg width="160" height="80" viewBox="0 0 160 80" aria-label="UFO">
              {/* Vòm kính + người ngoài hành tinh xanh */}
              <ellipse cx="80" cy="34" rx="34" ry="24" fill="#c3ebef" fillOpacity="0.88" stroke="#eef7f0" strokeWidth="3.5" />
              <ellipse cx="80" cy="34" rx="14" ry="13" fill="#46b872" />
              <circle cx="75" cy="32" r="2.5" fill="#102418" />
              <circle cx="85" cy="32" r="2.5" fill="#102418" />
              <path d="M75 39 Q80 43 85 39" stroke="#102418" strokeWidth="2" fill="none" strokeLinecap="round" />
              {/* Thân đĩa bay trắng bạc */}
              <ellipse cx="80" cy="46" rx="74" ry="18" fill="#dbe3e6" stroke="#ffffff" strokeWidth="3.5" />
              <ellipse cx="80" cy="49" rx="56" ry="8" fill="#9fb0b6" />
              {/* Đèn nhấp nháy nhiều màu */}
              {[24, 48, 80, 112, 136].map((x, idx) => (
                <circle
                  key={x}
                  cx={x}
                  cy="49"
                  r="4"
                  fill={["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff6b6b"][idx]}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Danh sách học sinh dưới phố */}
        {candidates.map((student, index) => {
          const spot = SPOTS[index % SPOTS.length];
          const isCurrent = currentTarget?.id === student.id;
          const isAlreadyPicked = pickedWinners.some((w) => w.id === student.id);
          const isAbsent = absentIds.includes(student.id);
          const shortName = student.fullName.split(" ").slice(-2).join(" ");

          // Học sinh nằm gần tia quét của UFO sẽ bị nhấc lơ lửng
          const inBeam =
            (phase === "scanning" || phase === "abducting") &&
            !isAbsent &&
            Math.abs(spot[0] - ufoX) < 12;

          let topPos: number = spot[1];
          let scale = 1;
          let rotate = 0;

          if (isCurrent && phase === "abducting") {
            topPos = 24 + (spot[1] - 24) * (1 - liftProgress / 100);
            scale = 1 - liftProgress / 180;
            rotate = (liftProgress / 100) * 14;
          } else if (inBeam && phase === "scanning") {
            topPos = spot[1] - 6 - (index % 3) * 2;
            rotate = index % 2 === 0 ? -12 : 12;
          }

          // Bóng thoại
          let bubbleText: string | null = null;
          let bubbleWarn = false;
          if (phase === "idle" && idleBubble?.index === index && !isAbsent) {
            bubbleText = idleBubble.text;
          } else if (phase === "scanning" && inBeam) {
            bubbleText = PANIC_BUBBLES[index % PANIC_BUBBLES.length];
          } else if (phase === "abducting" && isCurrent) {
            bubbleText = CHOSEN_BUBBLES[index % CHOSEN_BUBBLES.length];
            bubbleWarn = true;
          }

          const skin = SKIN_TONES[index % SKIN_TONES.length];
          const hair = HAIR_COLORS[index % HAIR_COLORS.length];
          const bag = BACKPACK_COLORS[index % BACKPACK_COLORS.length];

          return (
            <button
              key={student.id}
              type="button"
              disabled={phase !== "idle"}
              onClick={() =>
                setAbsentIds((prev) =>
                  isAbsent ? prev.filter((id) => id !== student.id) : [...prev, student.id]
                )
              }
              title={
                isAbsent
                  ? `${student.fullName} — Vắng (nhấn để khôi phục)`
                  : `${student.fullName} — Nhấn để báo vắng`
              }
              className="ufo-student-node absolute z-20 flex flex-col items-center border-0 bg-transparent p-0 disabled:cursor-default"
              style={{
                left: `${spot[0]}%`,
                top: `${topPos}%`,
                transform: `translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`,
                opacity: isAbsent ? 0.35 : isAlreadyPicked && phase !== "result" ? 0.15 : 1,
              }}
            >
              {/* Bóng thoại nhân vật */}
              {bubbleText && (
                <div
                  className={`mb-1 max-w-[140px] rounded-xl px-2 py-1 text-[10px] font-bold shadow-lg whitespace-normal leading-tight ${
                    bubbleWarn
                      ? "border border-amber-300 bg-amber-400 text-slate-900"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {bubbleText}
                </div>
              )}

              {/* Thẻ tên viên thuốc trắng nối xuống đầu */}
              <span
                className={`max-w-[96px] truncate rounded-full border bg-white px-2 py-0.5 text-[10px] font-extrabold shadow sm:max-w-[118px] ${
                  isCurrent && phase !== "idle"
                    ? "border-amber-400 text-rose-700 ring-2 ring-amber-300"
                    : "border-[#d4dec8] text-[#36533e]"
                }`}
              >
                {shortName}
              </span>
              <span className="h-1.5 w-[1.5px] bg-white/80" />

              {/* Nhân vật học sinh đồng phục trắng + ba lô */}
              <svg
                width="30"
                height="50"
                viewBox="0 0 34 56"
                style={{
                  animation:
                    phase === "idle" && !isAbsent
                      ? `ufo-walk ${1.3 + (index % 4) * 0.22}s ease-in-out infinite`
                      : undefined,
                }}
                aria-hidden="true"
              >
                {/* Ba lô */}
                <rect x="6" y="20" width="22" height="15" rx="4" fill={bag} />
                {/* Đầu & Tóc */}
                <circle cx="17" cy="10" r="7" fill={skin} />
                <path d="M10 9 Q11 1 18 2 Q25 2 24 10 Q18 6 10 9Z" fill={hair} />
                {index % 4 === 0 && (
                  <g stroke="#2a2d34" strokeWidth="1.2" fill="none">
                    <circle cx="14.5" cy="10.5" r="2" />
                    <circle cx="19.5" cy="10.5" r="2" />
                  </g>
                )}
                {/* Áo trắng đồng phục */}
                <path d="M11 19 Q17 16 23 19 L25 36 H9 Z" fill="#ffffff" stroke="#d5dde0" strokeWidth="1" />
                {/* Tay */}
                <path d="M10 21 L6 32 M24 21 L28 32" stroke={skin} strokeWidth="2.8" strokeLinecap="round" />
                {/* Quần & Giày */}
                <path d="M13 36 L11 50 M21 36 L23 50" stroke="#2d394b" strokeWidth="3.8" strokeLinecap="round" />
                <path d="M9 51 H13 M20 51 H24" stroke="#f0ede4" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </button>
          );
        })}

        {/* Nút Bật âm thanh nổi góc dưới trái */}
        <div className="absolute bottom-3 left-3 z-30 sm:bottom-4 sm:left-4">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-xs font-extrabold shadow-lg transition-transform active:scale-95 ${
              soundEnabled
                ? "border-[#f3c64f] bg-[#fbbf24] text-slate-900"
                : "border-white/40 bg-slate-800/85 text-white"
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>
              {phase === "approaching"
                ? "Có tín hiệu từ ngoài vũ trụ!"
                : soundEnabled
                ? "Âm thanh: Bật"
                : "Bật âm thanh"}
            </span>
          </button>
        </div>

        {/* ================= BẢNG KẾT QUẢ: KHOANG HÀNH KHÁCH ================= */}
        {phase === "result" && pickedWinners.length > 0 && (
          <div
            className="absolute left-1/2 top-[8%] z-40 w-[92%] max-w-md -translate-x-1/2"
            style={{ animation: "ufo-drop-panel 0.45s cubic-bezier(.16, 1, .3, 1) forwards" }}
          >
            {/* Hai dây treo khoang tàu */}
            <div className="mx-auto flex w-48 justify-between px-4">
              <div className="h-8 w-1 bg-slate-300 shadow" />
              <div className="h-8 w-1 bg-slate-300 shadow" />
            </div>

            <div className="relative rounded-3xl border-4 border-[#e5ebd9] bg-[#fdfdf6] p-5 text-center text-[#2f4d39] shadow-2xl">
              {/* Con dấu ĐÃ BẮT */}
              <div className="absolute -right-2 -top-3 rotate-12 rounded-xl border-2 border-rose-500 bg-rose-50 px-3 py-1 text-xs font-black tracking-wider text-rose-600 shadow">
                ĐÃ BẮT
              </div>

              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#2f6f4e] px-4 py-1 text-xs font-black tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>KHOANG HÀNH KHÁCH</span>
              </div>

              <p className="text-xs font-semibold text-[#66806c]">
                Vũ trụ tò mò: bạn sẵn sàng chưa? Hành khách đã lên tàu!
              </p>

              {/* Danh sách học sinh được gọi */}
              <div className="my-4 space-y-2 max-h-56 overflow-y-auto px-1">
                {pickedWinners.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#dce6d5] bg-white px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e6f3ea] text-lg font-black text-[#2f6f4e]">
                        🛸
                      </div>
                      <div className="text-left min-w-0">
                        <div className="truncate text-lg font-black text-[#1f3b28]">
                          {w.fullName}
                        </div>
                        <div className="text-[11px] font-semibold text-[#6c8572]">
                          {w.role || "Học sinh lớp 11A10"}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => speakVietnamese(w.fullName)}
                      title="Đọc lại tên"
                      className="rounded-xl border border-[#dce6d5] p-2 text-[#3a6b4d] hover:bg-[#edf5ef]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {latestWinner && (
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-xl bg-[#3c8c62] px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#276143] hover:bg-[#337a55] active:translate-y-0.5"
                  >
                    Đóng &amp; Chơi tiếp
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= MODAL CÀI ĐẶT ================= */}
        {isSettingsOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border border-[#dce4d2] bg-[#fdfdf6] p-5 text-[#2f4d39] shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-[#e5eadc] pb-3">
                <h3 className="text-base font-black">🛸 CHUYẾN BAY CỦA LỚP MÌNH — Cài đặt</h3>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="rounded-lg p-1 hover:bg-black/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label className="mb-1.5 block font-bold text-[#4a6953]">Độ hồi hộp</label>
                  <div className="grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSuspenseRounds(r)}
                        className={`rounded-xl border px-3 py-2 font-bold ${
                          suspenseRounds === r
                            ? "border-[#3c8c62] bg-[#3c8c62] text-white"
                            : "border-[#d8e1d0] bg-white text-[#4a6953]"
                        }`}
                      >
                        {r} vòng
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-bold text-[#4a6953]">Thời gian gọi mỗi bạn</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "fast", label: "Nhanh · 6s" },
                        { id: "medium", label: "Vừa · 12s" },
                        { id: "long", label: "Kịch · 18s" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDurationPreset(opt.id)}
                        className={`rounded-xl border px-2 py-2 font-bold ${
                          durationPreset === opt.id
                            ? "border-[#3c8c62] bg-[#3c8c62] text-white"
                            : "border-[#d8e1d0] bg-white text-[#4a6953]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-[#e3eadb] bg-white p-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold">Âm thanh trò chơi</span>
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={(e) => setSoundEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#3c8c62]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold">Giọng đọc tên (Web Speech)</span>
                    <input
                      type="checkbox"
                      checked={voiceEnabled}
                      onChange={(e) => setVoiceEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#3c8c62]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold">Tự động đọc tên kết quả</span>
                    <input
                      type="checkbox"
                      checked={autoReadResult}
                      onChange={(e) => setAutoReadResult(e.target.checked)}
                      className="h-4 w-4 accent-[#3c8c62]"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold">Còi báo động khi UFO đến</span>
                    <input
                      type="checkbox"
                      checked={sirenEnabled}
                      onChange={(e) => setSirenEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#3c8c62]"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODAL HƯỚNG DẪN ================= */}
        {isHelpOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border border-[#dce4d2] bg-[#fdfdf6] p-5 text-[#2f4d39] shadow-2xl">
              <div className="mb-3 flex items-center justify-between border-b border-[#e5eadc] pb-2">
                <h3 className="text-base font-black">Hướng dẫn chơi UFO Gọi Tên</h3>
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(false)}
                  className="rounded-lg p-1 hover:bg-black/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#43604b]">
                <li>• Nhấn nút <strong>Bắt đầu</strong> hoặc phím <strong>SPACE</strong> để gọi đĩa bay UFO xuống lớp.</li>
                <li>• Chỉnh ô <strong>Số bạn được gọi</strong> để gọi cùng lúc 1 hoặc nhiều học sinh trong 1 lượt.</li>
                <li>• Nhấn trực tiếp vào học sinh đang đứng dưới phố để <strong>báo vắng</strong> (mờ đi) hoặc khôi phục lại.</li>
                <li>• Mở <strong>Cài đặt</strong> để tùy chỉnh số vòng hồi hộp, tốc độ và giọng đọc tên tự động.</li>
              </ul>
            </div>
          </div>
        )}
        {/* Trạng thái danh sách trống hoặc tất cả đều vắng */}
        {available.length === 0 && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border border-[#dce4d2] bg-[#fdfdf6] p-6 text-center text-[#2f4d39] shadow-2xl">
              <div className="mb-2 text-4xl">🛸</div>
              <p className="text-sm font-black">
                {candidates.length === 0
                  ? "Chưa có học sinh nào trên phố tuyết"
                  : "Tất cả học sinh đang được báo vắng"}
              </p>
              <p className="mt-1 text-xs text-[#5d7764]">
                {candidates.length === 0
                  ? "Hãy thêm hoặc khôi phục danh sách học sinh để UFO bắt đầu gọi tên!"
                  : "Nhấn nút bên dưới để khôi phục toàn bộ danh sách."}
              </p>
              {candidates.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAbsentIds([])}
                  className="mt-4 rounded-xl bg-[#3c8c62] px-5 py-2 text-xs font-extrabold text-white shadow hover:bg-[#337a55]"
                >
                  Khôi phục tất cả ({candidates.length})
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ================= FOOTER BAR: ĐIỀU KHIỂN ================= */}
      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#e4e6d8] bg-[#fffef8] px-4 py-3.5 sm:gap-4">
        <button
          type="button"
          onClick={phase === "idle" ? start : reset}
          disabled={phase === "idle" && available.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3c8c62] px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#276143] hover:bg-[#347c56] active:translate-y-0.5 disabled:opacity-50"
        >
          <span>🛸</span>
          <span>
            {phase === "idle"
              ? "Bắt đầu"
              : phase === "result"
              ? "Vòng mới"
              : "UFO đang gọi tên..."}
          </span>
          {phase === "idle" && (
            <kbd className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-sans">SPACE</kbd>
          )}
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#617863]">Số bạn được gọi</span>
          <div className="flex items-center rounded-xl border-2 border-[#d4dec8] bg-white">
            <button
              type="button"
              aria-label="Giảm số bạn được gọi"
              disabled={phase !== "idle" || available.length === 0 || callCount <= 1}
              onClick={() => setCallCount((count) => Math.max(1, count - 1))}
              className="px-2 py-1.5 text-sm font-extrabold text-[#2f4d39] disabled:opacity-40"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={maxCallCount}
              step={1}
              aria-label="Số bạn được gọi"
              value={Math.min(callCount, maxCallCount)}
              disabled={phase !== "idle" || available.length === 0}
              onChange={(e) => {
                setCallCount(Math.max(1, Math.min(maxCallCount, Number(e.target.value) || 1)));
              }}
              className="w-10 border-0 bg-transparent px-1 py-1.5 text-center text-sm font-extrabold text-[#2f4d39] focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              aria-label="Tăng số bạn được gọi"
              disabled={phase !== "idle" || available.length === 0 || callCount >= maxCallCount}
              onClick={() => setCallCount((count) => Math.min(maxCallCount, count + 1))}
              className="px-2 py-1.5 text-sm font-extrabold text-[#2f4d39] disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfe4d4] bg-white px-3.5 py-2 text-xs font-bold text-[#5e7261] hover:bg-[#f2f6ee]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Vòng mới</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            title="Bật/tắt âm thanh"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfe4d4] bg-white px-3 py-2 text-xs font-bold text-[#5e7261] hover:bg-[#f2f6ee]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">Âm thanh</span>
          </button>

          <button
            type="button"
            onClick={() => setVoiceEnabled((prev) => !prev)}
            title="Bật/tắt giọng đọc tên"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfe4d4] bg-white px-3 py-2 text-xs font-bold text-[#5e7261] hover:bg-[#f2f6ee]"
          >
            {voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            <span className="hidden sm:inline">Giọng nói</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfe4d4] bg-white px-3.5 py-2 text-xs font-bold text-[#5e7261] hover:bg-[#f2f6ee]"
          >
            <Maximize2 className="h-4 w-4" />
            <span className="hidden sm:inline">Toàn màn hình</span>
          </button>

          {absentIds.length > 0 && (
            <button
              type="button"
              onClick={() => setAbsentIds([])}
              className="rounded-xl border border-[#dfe4d4] bg-white px-3 py-2 text-xs font-bold text-[#5e7261] hover:bg-[#f2f6ee]"
            >
              Bỏ báo vắng ({absentIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            title="Hướng dẫn"
            aria-label="Hướng dẫn"
            className="rounded-xl border border-[#dfe4d4] bg-white p-2 text-[#5e7261] hover:bg-[#f2f6ee]"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UfoAbductionGame;
