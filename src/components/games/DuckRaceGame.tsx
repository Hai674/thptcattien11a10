import React, { useRef, useEffect, useState, useCallback } from "react";
import { cyberAudio } from "@/utils/cyberAudio";
import { Trophy, RotateCcw, Play, Waves } from "lucide-react";

export interface DuckStudent {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

interface DuckRaceGameProps {
  candidates: DuckStudent[];
  onSelectWinner: (winner: DuckStudent) => void;
  className?: string;
  soundEnabled?: boolean;
}

// Bảng màu sặc sỡ cho các chú vịt bơi đua
const DUCK_COLORS = [
  { body: "#facc15", beak: "#ea580c" }, // Vàng tươi mỏ cam
  { body: "#38bdf8", beak: "#ea580c" }, // Xanh cyan
  { body: "#f472b6", beak: "#be185d" }, // Hồng phấn
  { body: "#4ade80", beak: "#ea580c" }, // Xanh lá
  { body: "#fb923c", beak: "#c2410c" }, // Cam đào
  { body: "#c084fc", beak: "#7e22ce" }, // Tím pastel
  { body: "#2dd4bf", beak: "#0f766e" }, // Teal ngọc
  { body: "#f87171", beak: "#991b1b" }, // Đỏ san hô
];

interface DuckState {
  student: DuckStudent;
  /** Tiến độ bơi chuẩn hóa từ 0 (vạch xuất phát) đến 1 (vạch đích) */
  progress: number;
  /** Vị trí làn bơi chuẩn hóa từ 0 đến 1 */
  laneRatio: number;
  speed: number;
  baseSpeed: number;
  colorIdx: number;
  isWinner: boolean;
  bobOffset: number;
}

export const DuckRaceGame: React.FC<DuckRaceGameProps> = ({
  candidates,
  onSelectWinner,
  className = "",
  soundEnabled = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number>(0);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ducksRef = useRef<DuckState[]>([]);
  const isRacingRef = useRef<boolean>(false);
  const winnerRef = useRef<DuckStudent | null>(null);
  const raceStateRef = useRef<"idle" | "countdown" | "racing" | "finished">("idle");
  const lastLeaderUpdateRef = useRef<number>(0);
  const lastLeaderIdRef = useRef<string | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 960, height: 480 });

  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [raceState, setRaceState] = useState<"idle" | "countdown" | "racing" | "finished">("idle");
  const [countdown, setCountdown] = useState<number>(3);
  const [topLeader, setTopLeader] = useState<DuckStudent | null>(null);
  const [finishedWinner, setFinishedWinner] = useState<DuckStudent | null>(null);

  useEffect(() => {
    raceStateRef.current = raceState;
  }, [raceState]);

  const clearTimers = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  }, []);

  // Khởi tạo đàn vịt ở vạch xuất phát (tọa độ chuẩn hóa không phụ thuộc kích thước pixel)
  const initDucks = useCallback(() => {
    const count = candidates.length;
    const initialDucks: DuckState[] = candidates.map((student, i) => ({
      student,
      progress: 0,
      laneRatio: count <= 1 ? 0.5 : i / (count - 1),
      speed: 0,
      baseSpeed: 0.145 + Math.random() * 0.045, // Hoàn thành trong ~6s
      colorIdx: i % DUCK_COLORS.length,
      isWinner: false,
      bobOffset: Math.random() * Math.PI * 2,
    }));

    ducksRef.current = initialDucks;
    lastLeaderIdRef.current = initialDucks[0]?.student.id ?? null;
    setTopLeader(initialDucks[0]?.student ?? null);
    setFinishedWinner(null);
  }, [candidates]);

  // Theo dõi kích thước khung để canvas luôn sắc nét theo DPR & responsive
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { width: rect.width, height: rect.height };
      }
    };
    updateSize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSize) : null;
    ro?.observe(el);
    window.addEventListener("resize", updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  // Dọn dẹp khi danh sách candidates thay đổi hoặc unmount
  useEffect(() => {
    clearTimers();
    isRacingRef.current = false;
    winnerRef.current = null;
    setRaceState("idle");
    raceStateRef.current = "idle";
    initDucks();
    return () => {
      clearTimers();
    };
  }, [initDucks, clearTimers]);

  // Vẽ hình ảnh chú vịt cao su
  const drawDuck = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      duck: DuckState,
      x: number,
      y: number,
      time: number,
      isFirst: boolean,
      scale: number
    ) => {
      const { student, colorIdx, isWinner, bobOffset } = duck;
      const color = DUCK_COLORS[colorIdx];
      const bob = Math.sin(time * 6 + bobOffset) * 2.5 * scale;
      const duckY = y + bob;
      const currentState = raceStateRef.current;

      ctx.save();
      ctx.translate(x, duckY);
      ctx.scale(scale, scale);

      // 1. Gợn sóng nước lăn tăn sau đuôi vịt
      if (currentState === "racing") {
        ctx.beginPath();
        ctx.ellipse(-13, 6, 9, 3, 0, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.fill();
      }

      // 2. Thân vịt cao su
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 10, 0, 0, 2 * Math.PI);
      ctx.fillStyle = color.body;
      ctx.fill();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Đuôi vịt vểnh lên
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(-17, -7);
      ctx.lineTo(-9, 4);
      ctx.fillStyle = color.body;
      ctx.fill();

      // 3. Đầu vịt
      ctx.beginPath();
      ctx.arc(8, -7, 7, 0, 2 * Math.PI);
      ctx.fillStyle = color.body;
      ctx.fill();
      ctx.stroke();

      // Mắt vịt to tròn
      ctx.beginPath();
      ctx.arc(10, -9, 2, 0, 2 * Math.PI);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10.5, -9.5, 0.7, 0, 2 * Math.PI);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // Mỏ vịt cam
      ctx.beginPath();
      ctx.moveTo(14, -7);
      ctx.lineTo(21, -5);
      ctx.lineTo(14, -3);
      ctx.closePath();
      ctx.fillStyle = color.beak;
      ctx.fill();

      // Cánh vịt
      ctx.beginPath();
      ctx.ellipse(-2, 0, 6, 4, 0.2, 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
      ctx.fill();

      // Vương miện vàng nếu là vịt dẫn đầu hoặc thắng cuộc
      if (isWinner || (isFirst && currentState === "racing" && duck.progress > 0.12)) {
        ctx.save();
        ctx.translate(8, -16);
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-2, -3);
        ctx.lineTo(0, -8);
        ctx.lineTo(2, -3);
        ctx.lineTo(6, -6);
        ctx.lineTo(5, 0);
        ctx.closePath();
        ctx.fillStyle = "#facc15";
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      }

      // 4. Bảng tên học sinh nổi trên đầu vịt (set font TRƯỚC measureText!)
      ctx.save();
      ctx.translate(0, -14);
      ctx.font = '700 9px "Be Vietnam Pro", system-ui, sans-serif';
      const shortName = student.fullName.split(" ").slice(-2).join(" ");
      const textWidth = ctx.measureText(shortName).width;

      ctx.fillStyle = isWinner ? "rgba(245, 158, 11, 0.96)" : "rgba(15, 23, 42, 0.88)";
      ctx.beginPath();
      ctx.roundRect(-textWidth / 2 - 5, -9, textWidth + 10, 12, 3);
      ctx.fill();
      ctx.strokeStyle = isWinner ? "#ffffff" : "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = isWinner ? "#0f172a" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(shortName, 0, -3);
      ctx.restore();

      ctx.restore();
    },
    []
  );

  // Vòng lặp vẽ khung cảnh dòng sông đua vịt chuẩn DPR
  useEffect(() => {
    const startTime = performance.now();
    lastFrameTimeRef.current = startTime;

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
          lastFrameTimeRef.current = now;
          const time = (now - startTime) / 1000;

          const { width, height } = sizeRef.current;
          const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          const targetW = Math.round(width * dpr);
          const targetH = Math.round(height * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const scale = Math.max(0.65, Math.min(1.15, width / 820));
          const bankHeight = Math.round(16 * scale);
          const startX = Math.round(Math.max(48, width * 0.08));
          const finishX = Math.round(width - Math.max(60, width * 0.09));
          const trackSpan = Math.max(1, finishX - startX);
          const paddingY = bankHeight + Math.round(28 * scale);
          const usableHeight = Math.max(20, height - paddingY * 2);

          ctx.clearRect(0, 0, width, height);

          // 1. Làn nước sông xanh Cyber Gradient
          const waterGrad = ctx.createLinearGradient(0, 0, 0, height);
          waterGrad.addColorStop(0, "#082f49");
          waterGrad.addColorStop(0.5, "#0369a1");
          waterGrad.addColorStop(1, "#075985");
          ctx.fillStyle = waterGrad;
          ctx.fillRect(0, 0, width, height);

          // 2. Các đợt sóng nước cuộn nhẹ
          ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
          ctx.lineWidth = 2;
          const waveCount = 6;
          for (let wave = 0; wave < waveCount; wave++) {
            const wy = bankHeight + ((height - bankHeight * 2) / (waveCount + 1)) * (wave + 1);
            ctx.beginPath();
            for (let wx = 0; wx <= width; wx += 24) {
              const dy = Math.sin((wx + time * 65 + wave * 55) * 0.022) * 3.5;
              if (wx === 0) ctx.moveTo(wx, wy + dy);
              else ctx.lineTo(wx, wy + dy);
            }
            ctx.stroke();
          }

          // 3. Bờ cỏ xanh 2 bên bờ sông
          ctx.fillStyle = "#14532d";
          ctx.fillRect(0, 0, width, bankHeight);
          ctx.fillRect(0, height - bankHeight, width, bankHeight);
          ctx.fillStyle = "#22c55e";
          ctx.fillRect(0, bankHeight - 3, width, 3);
          ctx.fillRect(0, height - bankHeight, width, 3);

          // 4. Vạch xuất phát
          ctx.save();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(startX, bankHeight);
          ctx.lineTo(startX, height - bankHeight);
          ctx.stroke();
          ctx.restore();

          ctx.font = `800 ${Math.round(10 * scale)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
          ctx.textAlign = "center";
          ctx.fillText("START", startX, bankHeight + Math.round(13 * scale));

          // 5. Vạch đích ca-rô thể thao
          const checkerSize = Math.max(6, Math.round(8 * scale));
          const numCheckers = Math.ceil((height - bankHeight * 2) / checkerSize);
          for (let c = 0; c < numCheckers; c++) {
            for (let col = 0; col < 2; col++) {
              ctx.fillStyle = (c + col) % 2 === 0 ? "#ffffff" : "#0f172a";
              ctx.fillRect(
                finishX + col * checkerSize,
                bankHeight + c * checkerSize,
                checkerSize,
                Math.min(checkerSize, height - bankHeight - (bankHeight + c * checkerSize))
              );
            }
          }

          ctx.font = `800 ${Math.round(10 * scale)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = "#facc15";
          ctx.textAlign = "center";
          ctx.fillText("FINISH", finishX + checkerSize, bankHeight + Math.round(13 * scale));

          // 6. Cập nhật tiến độ đàn vịt
          const ducks = ducksRef.current;
          if (isRacingRef.current && raceStateRef.current === "racing") {
            for (const duck of ducks) {
              const surge = Math.random() < 0.05 ? 0.14 + Math.random() * 0.2 : 0;
              duck.speed = duck.baseSpeed + surge;
              duck.progress = Math.min(1.02, duck.progress + duck.speed * dt);

              if (duck.progress >= 1 && !winnerRef.current) {
                winnerRef.current = duck.student;
                duck.isWinner = true;
                isRacingRef.current = false;
                raceStateRef.current = "finished";
                setRaceState("finished");
                setFinishedWinner(duck.student);
                if (soundEnabledRef.current) {
                  cyberAudio.playQuack();
                  cyberAudio.playWin();
                }

                const winningStudent = duck.student;
                finishTimerRef.current = setTimeout(() => {
                  finishTimerRef.current = null;
                  onSelectWinnerRef.current(winningStudent);
                }, 1600);
              }
            }
          }

          // Tìm vịt dẫn đầu và throttle cập nhật React state (~150ms)
          let leadDuck: DuckState | null = null;
          for (const d of ducks) {
            if (!leadDuck || d.progress > leadDuck.progress) leadDuck = d;
          }
          if (
            raceStateRef.current === "racing" &&
            leadDuck &&
            now - lastLeaderUpdateRef.current > 150 &&
            leadDuck.student.id !== lastLeaderIdRef.current
          ) {
            lastLeaderUpdateRef.current = now;
            lastLeaderIdRef.current = leadDuck.student.id;
            setTopLeader(leadDuck.student);
          }

          // Vẽ từng chú vịt (vẽ vịt thắng sau cùng để nổi bật trên cùng)
          const drawOrder = [...ducks].sort((a, b) => Number(a.isWinner) - Number(b.isWinner));
          for (const duck of drawOrder) {
            const x = startX + Math.min(1, duck.progress) * trackSpan;
            const y = paddingY + duck.laneRatio * usableHeight;
            drawDuck(ctx, duck, x, y, time, leadDuck?.student.id === duck.student.id, scale);
          }
        }
      }
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [drawDuck]);

  // Bắt đầu cuộc đua với đếm ngược 3, 2, 1, XUẤT PHÁT!
  const handleStartRace = () => {
    if (
      raceStateRef.current === "racing" ||
      raceStateRef.current === "countdown" ||
      candidates.length === 0
    ) {
      return;
    }
    clearTimers();
    initDucks();
    winnerRef.current = null;
    isRacingRef.current = false;
    raceStateRef.current = "countdown";
    setRaceState("countdown");
    setCountdown(3);
    if (soundEnabledRef.current) cyberAudio.playTick();

    let countVal = 3;
    countdownTimerRef.current = setInterval(() => {
      countVal -= 1;
      if (countVal <= 0) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(0);
        raceStateRef.current = "racing";
        setRaceState("racing");
        isRacingRef.current = true;
        if (soundEnabledRef.current) cyberAudio.playQuack();
      } else {
        setCountdown(countVal);
        if (soundEnabledRef.current) cyberAudio.playTick();
      }
    }, 750);
  };

  const handleReset = () => {
    clearTimers();
    isRacingRef.current = false;
    winnerRef.current = null;
    raceStateRef.current = "idle";
    setRaceState("idle");
    setCountdown(3);
    initDucks();
  };

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-md mx-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white/85 dark:bg-slate-950/70 p-8 text-center shadow-sm ${className}`}
      >
        <div className="mb-3 text-4xl">🦆</div>
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
          Chưa có chú vịt nào trên đường đua
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Hãy thêm hoặc khôi phục danh sách học sinh để bắt đầu cuộc đua vịt!
        </p>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-4xl mx-auto flex flex-col items-center space-y-3 ${className}`}>
      {/* 1. Thanh HUD dẫn đầu đường đua */}
      <div className="w-full px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-950/80 border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-2">
          <Waves className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
          <span className="font-bold text-slate-800 dark:text-slate-200">
            Cuộc đua vịt 11A10:{" "}
            <strong className="text-amber-600 dark:text-amber-400">
              {candidates.length} chú vịt
            </strong>
          </span>
        </div>

        {raceState === "racing" && topLeader && (
          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-700 dark:text-slate-300">
            <span className="text-amber-600 dark:text-amber-400 font-bold">TOP 1:</span>
            <span className="text-sky-700 dark:text-amber-300 font-bold animate-pulse">
              {topLeader.fullName}
            </span>
          </div>
        )}

        {raceState === "finished" && finishedWinner && (
          <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-300 animate-bounce">
            <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <span>VỊT VỀ ĐÍCH: {finishedWinner.fullName}</span>
          </div>
        )}
      </div>

      {/* 2. Khung vẽ Canvas dòng sông */}
      <div
        ref={containerRef}
        className="relative w-full aspect-[16/10] sm:aspect-[2.1/1] rounded-2xl overflow-hidden border-2 border-cyan-500/40 shadow-[0_12px_32px_rgba(8,47,73,0.4)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.8)] bg-slate-950"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Màn hình đếm ngược 3, 2, 1 */}
        {raceState === "countdown" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-sm animate-in fade-in">
            <div className="text-center space-y-2">
              <span className="block text-6xl sm:text-8xl font-black font-mono text-amber-400 drop-shadow-[0_0_30px_rgba(245,158,11,0.9)] animate-pulse">
                {countdown > 0 ? countdown : "GO!"}
              </span>
              <p className="text-sm font-bold text-white tracking-widest uppercase">
                {countdown > 0 ? "Chuẩn bị xuất phát..." : "XUẤT PHÁT!"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Nút điều khiển cuộc đua */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          disabled={raceState === "racing" || raceState === "countdown" || candidates.length === 0}
          onClick={handleStartRace}
          className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-display font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-xl flex items-center gap-2 active:scale-95 ${
            raceState === "racing" || raceState === "countdown"
              ? "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed"
              : "bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black shadow-amber-500/30 hover:shadow-amber-500/50 cursor-pointer hover:scale-105"
          }`}
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            {raceState === "countdown"
              ? "Đang đếm ngược..."
              : raceState === "racing"
              ? "Đang đua vịt..."
              : `Bắt đầu đua vịt (${candidates.length} bạn)`}
          </span>
        </button>

        {raceState === "finished" && (
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 sm:py-3 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Đua lại lượt mới</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default DuckRaceGame;
