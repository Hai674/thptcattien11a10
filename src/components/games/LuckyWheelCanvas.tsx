import React, { useEffect, useRef, useCallback, useState } from "react";
import { cyberAudio } from "@/utils/cyberAudio";

export interface Student {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

export interface LuckyWheelProps {
  candidates: Student[];
  isSpinning: boolean;
  onSpinStart: () => void;
  onSpinEnd: (winner: Student) => void;
  selectedPurpose?: string;
  className?: string;
  soundEnabled?: boolean;
}

export type LuckyWheelCanvasProps = LuckyWheelProps;

const LOGICAL_SIZE = 900;
const CENTER = LOGICAL_SIZE / 2;
const RADIUS = CENTER - 38;
const INNER_RADIUS = 72;

export const LuckyWheel: React.FC<LuckyWheelProps> = ({
  candidates,
  isSpinning,
  onSpinStart,
  onSpinEnd,
  className = "",
  soundEnabled = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const hudNumberRef = useRef<HTMLSpanElement | null>(null);
  const hudNameRef = useRef<HTMLSpanElement | null>(null);
  const lastTickTimeRef = useRef<number>(0);

  const currentAngleRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);
  const needleFrameRef = useRef<number>(0);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAnimatingRef = useRef<boolean>(false);

  const candidatesRef = useRef<Student[]>(candidates);
  const onSpinEndRef = useRef(onSpinEnd);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  useEffect(() => {
    onSpinEndRef.current = onSpinEnd;
  }, [onSpinEnd]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [canvasCssSize, setCanvasCssSize] = useState<number>(440);
  const [highlightWinnerIndex, setHighlightWinnerIndex] = useState<number | null>(null);
  const [isWaitingSuspense, setIsWaitingSuspense] = useState(false);
  const [activeCandidate, setActiveCandidate] = useState<Student | null>(candidates[0] || null);

  const count = Math.max(candidates.length, 1);
  const arc = (2 * Math.PI) / count;

  // Đồng bộ activeCandidate khi danh sách học sinh thay đổi (tránh stale index #00)
  useEffect(() => {
    if (isAnimatingRef.current || isWaitingSuspense) return;
    if (candidates.length === 0) {
      setActiveCandidate(null);
      setHighlightWinnerIndex(null);
      return;
    }
    setActiveCandidate((prev) =>
      prev && candidates.some((c) => c.id === prev.id) ? prev : candidates[0]
    );
    setHighlightWinnerIndex((prev) =>
      prev !== null && prev < candidates.length ? prev : null
    );
  }, [candidates, isWaitingSuspense]);

  // Theo dõi kích thước khung để resize canvas sắc nét theo DPR
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const clamped = Math.max(240, Math.min(480, Math.floor(w)));
        setCanvasCssSize(clamped);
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

  // Âm thanh tick được throttle để tránh nghẽn thread Web Audio khi quay tốc độ cao
  const playTickSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const now = performance.now();
    if (now - lastTickTimeRef.current < 42) return;
    lastTickTimeRef.current = now;
    cyberAudio.playTick();
  }, []);

  // 1. Pre-render đĩa quay vào offscreen canvas (logical 900x900) để đạt 60-120 FPS mượt mà
  const renderOffscreenDisc = useCallback(() => {
    const offscreen = document.createElement("canvas");
    offscreen.width = LOGICAL_SIZE;
    offscreen.height = LOGICAL_SIZE;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return null;

    // Vành ngoài Metallic Titanium
    ctx.save();
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, RADIUS + 18, 0, 2 * Math.PI);
    ctx.fillStyle = "#070b14";
    ctx.fill();

    ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER, CENTER, RADIUS + 4, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    if (candidates.length === 0) {
      return offscreen;
    }

    candidates.forEach((student, i) => {
      const startAngle = i * arc;
      const endAngle = startAngle + arc;

      ctx.save();
      ctx.beginPath();
      if (candidates.length === 1) {
        ctx.arc(CENTER, CENTER, RADIUS, 0, 2 * Math.PI);
      } else {
        ctx.moveTo(CENTER, CENTER);
        ctx.arc(CENTER, CENTER, RADIUS, startAngle, endAngle);
        ctx.closePath();
      }

      const radGrad = ctx.createRadialGradient(CENTER, CENTER, INNER_RADIUS, CENTER, CENTER, RADIUS);
      if (i % 2 === 0) {
        radGrad.addColorStop(0, "#080d1a");
        radGrad.addColorStop(0.4, "#0f172a");
        radGrad.addColorStop(1, "#17233f");
      } else {
        radGrad.addColorStop(0, "#0c081a");
        radGrad.addColorStop(0.4, "#130f28");
        radGrad.addColorStop(1, "#1e1642");
      }
      ctx.fillStyle = radGrad;
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Vẽ STT và Tên
      ctx.save();
      ctx.translate(CENTER, CENTER);
      ctx.rotate(startAngle + arc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";

      const isMany = count > 20;
      if (isMany) {
        ctx.font = '800 13px "JetBrains Mono", monospace';
        ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#fbbf24";
        ctx.fillText(String(i + 1).padStart(2, "0"), RADIUS - 10, 0);

        ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
        const shortName = student.fullName.split(" ").slice(-2).join(" ");
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.fillText(shortName, RADIUS - 36, 0);
      } else {
        ctx.font = '700 14px "Be Vietnam Pro", sans-serif';
        ctx.fillStyle = "#ffffff";
        ctx.fillText(student.fullName, RADIUS - 18, 0);
      }

      ctx.restore();
      ctx.restore();
    });

    return offscreen;
  }, [candidates, count, arc]);

  useEffect(() => {
    offscreenCanvasRef.current = renderOffscreenDisc();
  }, [renderOffscreenDisc]);

  // 2. Hàm vẽ khung hình với chuẩn DPR scaling
  const drawWheel = useCallback((rotation: number, winningIdx: number | null = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const list = candidatesRef.current;
    const listCount = Math.max(list.length, 1);
    const sliceArc = (2 * Math.PI) / listCount;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetPx = Math.round(canvasCssSize * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    const scale = (canvasCssSize * dpr) / LOGICAL_SIZE;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    // A. Vẽ đĩa quay đã pre-render
    if (offscreenCanvasRef.current) {
      ctx.save();
      ctx.translate(CENTER, CENTER);
      ctx.rotate(rotation);
      ctx.drawImage(offscreenCanvasRef.current, -CENTER, -CENTER, LOGICAL_SIZE, LOGICAL_SIZE);

      // Highlight ô trúng giải
      if (winningIdx !== null && list[winningIdx]) {
        const winStart = winningIdx * sliceArc;
        const winEnd = winStart + sliceArc;

        ctx.beginPath();
        if (list.length === 1) {
          ctx.arc(0, 0, RADIUS, 0, 2 * Math.PI);
        } else {
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, RADIUS, winStart, winEnd);
          ctx.closePath();
        }

        const winGrad = ctx.createRadialGradient(0, 0, INNER_RADIUS, 0, 0, RADIUS);
        winGrad.addColorStop(0, "#fef08a");
        winGrad.addColorStop(0.35, "#f59e0b");
        winGrad.addColorStop(1, "#b45309");
        ctx.fillStyle = winGrad;
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.save();
        ctx.rotate(winStart + sliceArc / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        const winStudent = list[winningIdx];
        const isMany = listCount > 20;
        ctx.fillStyle = "#0f172a";
        if (isMany) {
          ctx.font = '800 13px "JetBrains Mono", monospace';
          ctx.fillText(String(winningIdx + 1).padStart(2, "0"), RADIUS - 10, 0);
          ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
          const shortName = winStudent.fullName.split(" ").slice(-2).join(" ");
          ctx.fillText(shortName, RADIUS - 36, 0);
        } else {
          ctx.font = '800 14.5px "Be Vietnam Pro", sans-serif';
          ctx.fillText(winStudent.fullName, RADIUS - 18, 0);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // B. Dàn đèn LED đuổi quanh vành
    const numBulbs = Math.min(Math.max(listCount, 32), 48);
    const bulbStep = (2 * Math.PI) / numBulbs;
    const activeBulbShift = Math.floor((rotation / (2 * Math.PI)) * numBulbs * 2);

    for (let b = 0; b < numBulbs; b++) {
      const bAngle = b * bulbStep;
      const bx = CENTER + Math.cos(bAngle) * (RADIUS + 12);
      const by = CENTER + Math.sin(bAngle) * (RADIUS + 12);
      const isBulbLit = winningIdx !== null ? true : (b + activeBulbShift) % 3 === 0;

      ctx.beginPath();
      ctx.arc(bx, by, isBulbLit ? 3.5 : 2.5, 0, 2 * Math.PI);
      ctx.fillStyle =
        winningIdx !== null
          ? "#fef08a"
          : isBulbLit
          ? b % 2 === 0
            ? "#38bdf8"
            : "#fbbf24"
          : "#1e293b";
      ctx.fill();
    }

    // C. Trục tâm tròn (Center Hub)
    ctx.save();
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, INNER_RADIUS, 0, 2 * Math.PI);
    const hubGrad = ctx.createRadialGradient(CENTER, CENTER, 10, CENTER, CENTER, INNER_RADIUS);
    hubGrad.addColorStop(0, "#0b0f19");
    hubGrad.addColorStop(1, "#030712");
    ctx.fillStyle = hubGrad;
    ctx.fill();

    ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER, CENTER, INNER_RADIUS - 6, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }, [canvasCssSize]);

  useEffect(() => {
    drawWheel(currentAngleRef.current, highlightWinnerIndex);
  }, [drawWheel, highlightWinnerIndex, candidates]);

  // 3. Vòng lặp animation (không bị restart khi parent re-render với mảng mới)
  useEffect(() => {
    if (!isSpinning) return;
    const list = candidatesRef.current;
    if (list.length === 0 || isAnimatingRef.current) return;

    isAnimatingRef.current = true;
    const spinList = [...list];
    const spinCount = spinList.length;
    const spinArc = (2 * Math.PI) / spinCount;

    setHighlightWinnerIndex(null);
    setIsWaitingSuspense(false);

    const winnerIdx = Math.floor(Math.random() * spinCount);
    const winnerStudent = spinList[winnerIdx];

    // Kim đặt ở đỉnh 12 giờ (1.5 * PI)
    const pointerAngle = 1.5 * Math.PI;
    const targetSliceCenter = (winnerIdx + 0.5) * spinArc;
    let targetRotation = (pointerAngle - targetSliceCenter) % (2 * Math.PI);
    if (targetRotation < 0) targetRotation += 2 * Math.PI;

    const startAngle = currentAngleRef.current;
    const normalizedStart = ((startAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

    let delta = targetRotation - normalizedStart;
    if (delta <= 0) delta += 2 * Math.PI;

    const fullSpins = 6 + Math.floor(Math.random() * 3);
    const totalAngleToRotate = delta + fullSpins * 2 * Math.PI;
    const finalAngle = startAngle + totalAngleToRotate;

    const duration = 5000;
    const startTime = performance.now();
    let lastSlicePassed = -1;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3.6);
      const currentRotation = startAngle + totalAngleToRotate * easeOut;

      currentAngleRef.current = currentRotation;
      drawWheel(currentRotation);

      const rawAngle = (((pointerAngle - currentRotation) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const currentSliceUnderPointer = Math.min(spinCount - 1, Math.floor(rawAngle / spinArc));

      if (currentSliceUnderPointer !== lastSlicePassed) {
        lastSlicePassed = currentSliceUnderPointer;
        const candidateNow = spinList[currentSliceUnderPointer];
        if (candidateNow) {
          if (hudNumberRef.current) {
            hudNumberRef.current.textContent = `#${String(currentSliceUnderPointer + 1).padStart(2, "0")}`;
          }
          if (hudNameRef.current) {
            hudNameRef.current.textContent = candidateNow.fullName;
          }
        }
        playTickSound();

        if (needleRef.current) {
          const deflectAngle = Math.max(4, Math.round(14 * (1 - progress)));
          needleRef.current.style.transform = `rotate(${deflectAngle}deg)`;
          cancelAnimationFrame(needleFrameRef.current);
          needleFrameRef.current = requestAnimationFrame(() => {
            if (needleRef.current) needleRef.current.style.transform = "rotate(0deg)";
          });
        }
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        currentAngleRef.current = finalAngle;
        setHighlightWinnerIndex(winnerIdx);
        setActiveCandidate(winnerStudent);
        setIsWaitingSuspense(true);
        drawWheel(finalAngle, winnerIdx);

        if (soundEnabledRef.current) {
          cyberAudio.playWin();
        }
        if (needleRef.current) {
          needleRef.current.style.transform = "scale(1.15) rotate(0deg)";
        }

        delayTimerRef.current = setTimeout(() => {
          isAnimatingRef.current = false;
          setIsWaitingSuspense(false);
          if (needleRef.current) needleRef.current.style.transform = "scale(1) rotate(0deg)";
          onSpinEndRef.current(winnerStudent);
        }, 1600);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      cancelAnimationFrame(needleFrameRef.current);
      if (delayTimerRef.current) {
        clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
      isAnimatingRef.current = false;
    };
  }, [isSpinning, drawWheel, playTickSound]);

  // Trạng thái danh sách trống
  if (candidates.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-950/70 p-8 text-center shadow-sm ${className}`}
      >
        <div className="mb-3 text-4xl">🎡</div>
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
          Chưa có học sinh nào trong vòng quay
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Hãy thêm hoặc khôi phục danh sách học sinh để bắt đầu quay nhé!
        </p>
      </div>
    );
  }

  const activeIdx = activeCandidate
    ? Math.max(0, candidates.findIndex((c) => c.id === activeCandidate.id))
    : 0;

  return (
    <div ref={containerRef} className={`w-full flex flex-col items-center select-none ${className}`}>
      {/* 1. Màn hình HUD LED quét tên trực tiếp theo thời gian thực */}
      <div
        className={`w-full max-w-[300px] sm:max-w-sm mb-3 px-3 py-2 rounded-xl border backdrop-blur-md transition-all duration-200 flex items-center justify-between gap-2 shadow-lg ${
          isWaitingSuspense
            ? "bg-amber-950/90 border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.4)]"
            : isSpinning
            ? "bg-slate-950/90 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
            : "bg-slate-900/90 dark:bg-slate-950/80 border-slate-700/60 dark:border-white/10"
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isWaitingSuspense
                ? "bg-amber-400 animate-bounce"
                : isSpinning
                ? "bg-cyan-400 animate-ping"
                : "bg-emerald-400"
            }`}
          />
          <span ref={hudNumberRef} className="font-mono text-xs text-amber-400 font-bold shrink-0">
            #{String(activeIdx + 1).padStart(2, "0")}
          </span>
          <span
            ref={hudNameRef}
            className={`font-display font-bold text-xs sm:text-sm truncate ${
              isWaitingSuspense
                ? "text-amber-200 drop-shadow-[0_0_8px_rgba(245,158,11,0.9)]"
                : "text-white"
            }`}
          >
            {activeCandidate ? activeCandidate.fullName : "Sẵn sàng quay..."}
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-300 shrink-0 font-medium">
          {isSpinning ? "QUÉT..." : isWaitingSuspense ? "CHỐT!" : "11A10"}
        </span>
      </div>

      {/* 2. Vòng quay Canvas & Kim chỉ 3D */}
      <div className="relative inline-flex items-center justify-center">
        {/* Kim chỉ thị cơ học Cyber Gold */}
        <div
          ref={needleRef}
          className="absolute -top-3 sm:-top-4 z-20 pointer-events-none transition-transform duration-75 origin-top filter drop-shadow-[0_6px_16px_rgba(245,158,11,0.85)]"
        >
          <div className="relative flex flex-col items-center">
            <svg width="32" height="44" viewBox="0 0 32 44" fill="none" className="sm:w-[38px] sm:h-[50px]">
              <path
                d="M16 44L3 12C1 7 4 0 10 0H22C28 0 31 7 29 12L16 44Z"
                fill="url(#needleMetallicGrad)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <path d="M16 44L16 0" stroke="rgba(255, 255, 255, 0.4)" strokeWidth="1" />
              <path d="M16 44L29 12C31 7 28 0 22 0H16V44Z" fill="rgba(0, 0, 0, 0.18)" />
              <defs>
                <linearGradient id="needleMetallicGrad" x1="16" y1="0" x2="16" y2="44" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fef08a" />
                  <stop offset="0.3" stopColor="#f59e0b" />
                  <stop offset="0.7" stopColor="#d97706" />
                  <stop offset="1" stopColor="#92400e" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute top-2.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-tr from-rose-500 to-amber-300 border-2 border-white shadow-[0_0_8px_#f59e0b]" />
          </div>
        </div>

        {/* Canvas vòng quay sắc nét theo DPR */}
        <canvas
          ref={canvasRef}
          style={{ width: canvasCssSize, height: canvasCssSize }}
          className="max-w-[84vw] max-h-[84vw] aspect-square drop-shadow-[0_14px_30px_rgba(15,23,42,0.55)] dark:drop-shadow-[0_15px_35px_rgba(0,0,0,0.9)]"
        />

        {/* Nút bấm tròn trung tâm */}
        <button
          type="button"
          disabled={isSpinning || isWaitingSuspense || candidates.length === 0}
          onClick={onSpinStart}
          className={`absolute z-10 w-16 h-16 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center font-display font-black text-[10px] sm:text-xs tracking-wider uppercase transition-all shadow-2xl active:scale-95 border-2 ${
            isSpinning || isWaitingSuspense
              ? "bg-slate-900 border-indigo-500/60 text-cyan-300 cursor-not-allowed opacity-95 animate-pulse shadow-indigo-500/30"
              : "bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 border-amber-400 text-amber-300 hover:scale-105 hover:border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.35)] cursor-pointer"
          }`}
        >
          <span>{isSpinning ? "ĐANG QUAY" : isWaitingSuspense ? "HỒI HỘP..." : "BẤM QUAY"}</span>
          <span className="text-[8px] sm:text-[9px] font-mono font-normal opacity-80 mt-0.5">
            {candidates.length} bạn
          </span>
        </button>
      </div>
    </div>
  );
};

export const LuckyWheelCanvas = LuckyWheel;
export default LuckyWheelCanvas;
