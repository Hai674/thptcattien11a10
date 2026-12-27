import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Play, RotateCcw, Shuffle, Trophy, Sparkles, CircleDot } from 'lucide-react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import { getGivenName } from '@/utils/nameUtils';

export interface MiniGameProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
  className?: string;
}

const MAX_BUCKETS = 14;
const BOARD_W = 760;
const BOARD_H = 520;
const BOARD_PAD_X = 28;
const TOP_DROP_Y = 34;
const PEG_START_Y = 82;
const BUCKET_HEIGHT = 76;
const BUCKET_TOP_Y = BOARD_H - BUCKET_HEIGHT - 12;

interface Peg {
  x: number;
  y: number;
  r: number;
  glow: number;
  hue: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

interface BallState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  settled: boolean;
  settleTimer: number;
  bucketIndex: number;
}

const NEON_COLORS = [
  '#22d3ee', // cyan
  '#818cf8', // indigo
  '#e879f9', // fuchsia
  '#34d399', // emerald
  '#fbbf24', // amber
  '#fb7185', // rose
  '#38bdf8', // sky
  '#a78bfa', // violet
];

function shufflePick(list: StudentCandidate[], max: number): StudentCandidate[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, max);
}

function playSfx(enabled: boolean | undefined, fn: () => void) {
  if (enabled === false) return;
  try {
    fn();
  } catch {
    // ignore audio failures on restricted contexts
  }
}

export const PlinkoDropGame: React.FC<MiniGameProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const winnerTimeoutRef = useRef<number | null>(null);
  const pegsRef = useRef<Peg[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<TrailPoint[]>([]);
  const ballRef = useRef<BallState>({
    active: false,
    x: BOARD_W / 2,
    y: TOP_DROP_Y,
    vx: 0,
    vy: 0,
    r: 9,
    settled: false,
    settleTimer: 0,
    bucketIndex: -1,
  });
  const soundEnabledRef = useRef(soundEnabled);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const winnerDeclaredRef = useRef(false);

  const [contenders, setContenders] = useState<StudentCandidate[]>(() =>
    candidates.length > MAX_BUCKETS ? shufflePick(candidates, MAX_BUCKETS) : [...candidates]
  );
  const [phase, setPhase] = useState<'idle' | 'dropping' | 'winner'>('idle');
  const [winner, setWinner] = useState<StudentCandidate | null>(null);
  const [winnerBucket, setWinnerBucket] = useState<number>(-1);
  const [dropSlotRatio, setDropSlotRatio] = useState<number>(0.5);

  const contendersRef = useRef<StudentCandidate[]>(contenders);
  const winnerBucketRef = useRef<number>(-1);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    contendersRef.current = contenders;
  }, [contenders]);

  useEffect(() => {
    winnerBucketRef.current = winnerBucket;
  }, [winnerBucket]);

  // Sync contenders when candidates list changes
  useEffect(() => {
    const next =
      candidates.length > MAX_BUCKETS ? shufflePick(candidates, MAX_BUCKETS) : [...candidates];
    setContenders(next);
    contendersRef.current = next;
    setPhase('idle');
    setWinner(null);
    setWinnerBucket(-1);
    winnerDeclaredRef.current = false;
    ballRef.current.active = false;
    ballRef.current.settled = false;
    trailRef.current = [];
    particlesRef.current = [];
    if (winnerTimeoutRef.current !== null) {
      window.clearTimeout(winnerTimeoutRef.current);
      winnerTimeoutRef.current = null;
    }
  }, [candidates]);

  // Build pegs once whenever contender count changes
  const buildPegs = useCallback((bucketCount: number) => {
    const pegs: Peg[] = [];
    const usableW = BOARD_W - BOARD_PAD_X * 2;
    const rows = 9;
    const pegAreaBottom = BUCKET_TOP_Y - 26;
    const rowStep = (pegAreaBottom - PEG_START_Y) / (rows - 1);
    const colsBase = Math.max(7, Math.min(13, bucketCount + 1));

    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? colsBase : colsBase - 1;
      const span = r % 2 === 0 ? usableW - 28 : usableW - 28 - usableW / colsBase;
      const startX = (BOARD_W - span) / 2;
      const stepX = cols > 1 ? span / (cols - 1) : 0;
      const y = PEG_START_Y + r * rowStep;

      for (let c = 0; c < cols; c++) {
        pegs.push({
          x: startX + c * stepX,
          y,
          r: 4.5,
          glow: 0,
          hue: NEON_COLORS[(r + c) % NEON_COLORS.length],
        });
      }
    }
    pegsRef.current = pegs;
  }, []);

  useEffect(() => {
    buildPegs(Math.max(2, contenders.length));
  }, [contenders.length, buildPegs]);

  const spawnBurst = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 3.8;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        life: 0,
        maxLife: 22 + Math.random() * 18,
        size: 1.8 + Math.random() * 2.5,
        color,
      });
    }
  };

  const resetBall = useCallback(() => {
    if (winnerTimeoutRef.current !== null) {
      window.clearTimeout(winnerTimeoutRef.current);
      winnerTimeoutRef.current = null;
    }
    winnerDeclaredRef.current = false;
    setWinner(null);
    setWinnerBucket(-1);
    winnerBucketRef.current = -1;
    setPhase('idle');
    trailRef.current = [];
    particlesRef.current = [];
    ballRef.current = {
      active: false,
      x: BOARD_PAD_X + (BOARD_W - BOARD_PAD_X * 2) * dropSlotRatio,
      y: TOP_DROP_Y,
      vx: 0,
      vy: 0,
      r: 9,
      settled: false,
      settleTimer: 0,
      bucketIndex: -1,
    };
  }, [dropSlotRatio]);

  const handleDrop = useCallback(() => {
    const list = contendersRef.current;
    if (list.length === 0) return;
    if (winnerTimeoutRef.current !== null) {
      window.clearTimeout(winnerTimeoutRef.current);
      winnerTimeoutRef.current = null;
    }

    winnerDeclaredRef.current = false;
    setWinner(null);
    setWinnerBucket(-1);
    winnerBucketRef.current = -1;
    setPhase('dropping');
    trailRef.current = [];
    particlesRef.current = [];

    const jitterX = (Math.random() - 0.5) * 18;
    const baseDropX = BOARD_PAD_X + 24 + (BOARD_W - BOARD_PAD_X * 2 - 48) * dropSlotRatio;
    const startX = Math.max(BOARD_PAD_X + 20, Math.min(BOARD_W - BOARD_PAD_X - 20, baseDropX + jitterX));

    ballRef.current = {
      active: true,
      x: startX,
      y: TOP_DROP_Y,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0.8,
      r: 9,
      settled: false,
      settleTimer: 0,
      bucketIndex: -1,
    };

    playSfx(soundEnabledRef.current, () => cyberAudio.playClick());
  }, [dropSlotRatio]);

  const handleShuffleBoard = useCallback(() => {
    if (candidates.length <= MAX_BUCKETS) return;
    const next = shufflePick(candidates, MAX_BUCKETS);
    setContenders(next);
    contendersRef.current = next;
    resetBall();
    playSfx(soundEnabledRef.current, () => cyberAudio.playTick());
  }, [candidates, resetBall]);

  // Main Canvas render + physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(300, Math.round(rect.width * dpr));
      const height = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.6667, 1.8);
      lastTime = now;

      const list = contendersRef.current;
      const count = Math.max(1, list.length);
      const usableW = BOARD_W - BOARD_PAD_X * 2;
      const bucketW = usableW / count;
      const ball = ballRef.current;

      // --- Physics update ---
      if (ball.active && !ball.settled) {
        const gravity = 0.28 * dt;
        ball.vy += gravity;
        ball.vx *= Math.pow(0.994, dt);
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Side walls
        const leftWall = BOARD_PAD_X + ball.r;
        const rightWall = BOARD_W - BOARD_PAD_X - ball.r;
        if (ball.x < leftWall) {
          ball.x = leftWall;
          ball.vx = Math.abs(ball.vx) * 0.72 + 0.4;
          spawnBurst(leftWall, ball.y, '#22d3ee', 5);
        } else if (ball.x > rightWall) {
          ball.x = rightWall;
          ball.vx = -Math.abs(ball.vx) * 0.72 - 0.4;
          spawnBurst(rightWall, ball.y, '#22d3ee', 5);
        }

        // Peg collisions
        for (const peg of pegsRef.current) {
          const dx = ball.x - peg.x;
          const dy = ball.y - peg.y;
          const distSq = dx * dx + dy * dy;
          const minDist = ball.r + peg.r;
          if (distSq < minDist * minDist && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            ball.x += nx * overlap;
            ball.y += ny * overlap;

            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              const restitution = 0.62;
              ball.vx = (ball.vx - (1 + restitution) * dot * nx) * 0.96 + (Math.random() - 0.5) * 0.85;
              ball.vy = (ball.vy - (1 + restitution) * dot * ny) * 0.96;
              // Prevent getting stuck straight vertically on top of a peg
              if (Math.abs(ball.vx) < 0.35) {
                ball.vx += (Math.random() < 0.5 ? -1 : 1) * 0.9;
              }
              peg.glow = 1;
              spawnBurst(peg.x + nx * peg.r, peg.y + ny * peg.r, peg.hue, 6);
              playSfx(soundEnabledRef.current, () => cyberAudio.playTick());
            }
          }
        }

        // Bucket divider walls
        if (ball.y > BUCKET_TOP_Y - ball.r && count > 1) {
          for (let i = 1; i < count; i++) {
            const divX = BOARD_PAD_X + i * bucketW;
            const distX = ball.x - divX;
            const minGap = ball.r + 1.5;
            if (Math.abs(distX) < minGap) {
              if (ball.y < BUCKET_TOP_Y + 6) {
                // Top cap of divider deflects left or right cleanly
                const pushDir = distX >= 0 ? 1 : -1;
                ball.x = divX + pushDir * minGap;
                ball.vx = pushDir * Math.max(0.8, Math.abs(ball.vx) * 0.55);
              } else {
                ball.x = divX + (distX >= 0 ? minGap : -minGap);
                ball.vx *= -0.35;
              }
            }
          }
        }

        // Trail update
        trailRef.current.push({ x: ball.x, y: ball.y, alpha: 0.9 });
        if (trailRef.current.length > 22) {
          trailRef.current.shift();
        }

        // Floor / bucket settle
        const floorY = BUCKET_TOP_Y + 24;
        if (ball.y >= floorY) {
          ball.y = floorY;
          if (Math.abs(ball.vy) > 1.8) {
            ball.vy = -ball.vy * 0.32;
            ball.vx *= 0.65;
          } else {
            ball.vy = 0;
            ball.vx *= 0.72;
            ball.settleTimer += dt;
            if (ball.settleTimer > 8) {
              ball.settled = true;
              const rawIdx = Math.floor((ball.x - BOARD_PAD_X) / bucketW);
              const idx = Math.max(0, Math.min(list.length - 1, rawIdx));
              ball.bucketIndex = idx;
              // Snap gently to bucket center visually
              ball.x = BOARD_PAD_X + (idx + 0.5) * bucketW;

              if (!winnerDeclaredRef.current && list[idx]) {
                winnerDeclaredRef.current = true;
                const chosen = list[idx];
                winnerBucketRef.current = idx;
                setWinnerBucket(idx);
                setWinner(chosen);
                setPhase('winner');
                spawnBurst(ball.x, ball.y, '#fbbf24', 28);
                spawnBurst(ball.x, ball.y, '#22d3ee', 20);
                playSfx(soundEnabledRef.current, () => cyberAudio.playFanfare());

                try {
                  confetti({
                    particleCount: 80,
                    spread: 70,
                    origin: { y: 0.65 },
                    colors: ['#22d3ee', '#e879f9', '#fbbf24', '#34d399'],
                  });
                } catch {
                  // ignore confetti errors
                }

                winnerTimeoutRef.current = window.setTimeout(() => {
                  onSelectWinnerRef.current(chosen);
                }, 1350);
              }
            }
          }
        }
      }

      // Decay peg glow
      for (const peg of pegsRef.current) {
        if (peg.glow > 0) peg.glow = Math.max(0, peg.glow - 0.045 * dt);
      }

      // Decay trail
      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].alpha -= 0.042 * dt;
        if (trailRef.current[i].alpha <= 0) trailRef.current.splice(i, 1);
      }

      // Update particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.08 * dt;
        if (p.life >= p.maxLife) particlesRef.current.splice(i, 1);
      }

      // --- Render ---
      ctx.save();
      ctx.scale(canvas.width / BOARD_W, canvas.height / BOARD_H);

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, BOARD_H);
      bg.addColorStop(0, '#070b18');
      bg.addColorStop(0.55, '#0b1229');
      bg.addColorStop(1, '#111633');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Subtle cyber grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = BOARD_PAD_X; gx <= BOARD_W - BOARD_PAD_X; gx += 44) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, BOARD_H);
        ctx.stroke();
      }
      for (let gy = 0; gy <= BOARD_H; gy += 44) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(BOARD_W, gy);
        ctx.stroke();
      }

      // Side rails
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(BOARD_PAD_X, 20);
      ctx.lineTo(BOARD_PAD_X, BOARD_H - 12);
      ctx.moveTo(BOARD_W - BOARD_PAD_X, 20);
      ctx.lineTo(BOARD_W - BOARD_PAD_X, BOARD_H - 12);
      ctx.stroke();

      // Drop indicator rail at top when idle
      const indicatorX = BOARD_PAD_X + 24 + (usableW - 48) * dropSlotRatio;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(BOARD_PAD_X + 24, TOP_DROP_Y);
      ctx.lineTo(BOARD_W - BOARD_PAD_X - 24, TOP_DROP_Y);
      ctx.stroke();

      if (!ball.active) {
        ctx.save();
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(indicatorX, TOP_DROP_Y, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ecfeff';
        ctx.beginPath();
        ctx.arc(indicatorX - 2, TOP_DROP_Y - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw pegs
      for (const peg of pegsRef.current) {
        if (peg.glow > 0.01) {
          ctx.save();
          ctx.strokeStyle = peg.hue;
          ctx.globalAlpha = peg.glow * 0.7;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r + (1 - peg.glow) * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = peg.glow > 0.2 ? '#ffffff' : '#94a3b8';
        ctx.shadowColor = peg.glow > 0.05 ? peg.hue : 'rgba(56,189,248,0.45)';
        ctx.shadowBlur = peg.glow > 0.05 ? 16 : 6;
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, peg.r + peg.glow * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw student buckets
      for (let i = 0; i < list.length; i++) {
        const bx = BOARD_PAD_X + i * bucketW;
        const isWin = i === winnerBucketRef.current;
        const accent = NEON_COLORS[i % NEON_COLORS.length];

        ctx.save();
        if (isWin) {
          const wg = ctx.createLinearGradient(bx, BUCKET_TOP_Y, bx, BUCKET_TOP_Y + BUCKET_HEIGHT);
          wg.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
          wg.addColorStop(1, 'rgba(245, 158, 11, 0.2)');
          ctx.fillStyle = wg;
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 18;
        } else {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 41, 59, 0.78)' : 'rgba(15, 23, 42, 0.85)';
        }
        ctx.fillRect(bx + 1.5, BUCKET_TOP_Y, bucketW - 3, BUCKET_HEIGHT);

        // Top neon rim of bucket
        ctx.fillStyle = isWin ? '#fbbf24' : accent;
        ctx.fillRect(bx + 2, BUCKET_TOP_Y, bucketW - 4, isWin ? 4.5 : 3);

        // Divider wall
        if (i > 0) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.fillRect(bx - 1.5, BUCKET_TOP_Y - 6, 3, BUCKET_HEIGHT + 6);
        }

        // Student label
        const label = getGivenName(list[i].fullName) || list[i].fullName;
        ctx.fillStyle = isWin ? '#fef3c7' : '#e2e8f0';
        ctx.font = `700 ${count > 10 ? 10 : count > 6 ? 11.5 : 13}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const maxTextW = Math.max(20, bucketW - 8);
        ctx.fillText(label, bx + bucketW / 2, BUCKET_TOP_Y + BUCKET_HEIGHT / 2 + 8, maxTextW);

        // Index badge
        ctx.fillStyle = isWin ? '#fbbf24' : 'rgba(148, 163, 184, 0.7)';
        ctx.font = '600 9px ui-monospace, monospace';
        ctx.fillText(`#${i + 1}`, bx + bucketW / 2, BUCKET_TOP_Y + 18, maxTextW);
        ctx.restore();
      }

      // Draw trail
      for (const t of trailRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, t.alpha * 0.48);
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 4.5 * t.alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw particles
      for (const p of particlesRef.current) {
        const a = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw active ball
      if (ball.active) {
        ctx.save();
        const ballGrad = ctx.createRadialGradient(
          ball.x - 3,
          ball.y - 3,
          1,
          ball.x,
          ball.y,
          ball.r
        );
        ballGrad.addColorStop(0, '#ffffff');
        ballGrad.addColorStop(0.45, ball.settled ? '#fde047' : '#67e8f9');
        ballGrad.addColorStop(1, ball.settled ? '#f59e0b' : '#0284c7');
        ctx.fillStyle = ballGrad;
        ctx.shadowColor = ball.settled ? '#fbbf24' : '#22d3ee';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (winnerTimeoutRef.current !== null) window.clearTimeout(winnerTimeoutRef.current);
      ro.disconnect();
    };
  }, [dropSlotRatio]);

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-4xl mx-auto p-8 rounded-2xl border border-white/10 bg-slate-900/70 text-center space-y-2 ${className}`}
      >
        <CircleDot className="w-8 h-8 mx-auto text-cyan-400/70" />
        <p className="text-sm font-semibold text-slate-200">Chưa có học sinh trong danh sách</p>
        <p className="text-xs text-slate-400">Hãy thêm ít nhất 1 học sinh để thả bóng Plinko Neon.</p>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-5xl mx-auto space-y-3 ${className}`}>
      {/* Header / Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-900/75 border border-cyan-500/20 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/25 to-fuchsia-500/25 border border-cyan-400/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="text-left min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              Thả Bóng Plinko Neon
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {candidates.length > MAX_BUCKETS
                ? `Hiển thị ${contenders.length} / ${candidates.length} học sinh ngẫu nhiên mỗi lượt`
                : `${contenders.length} ô thí sinh đang chờ bóng rơi`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {candidates.length > MAX_BUCKETS && (
            <button
              type="button"
              onClick={handleShuffleBoard}
              disabled={phase === 'dropping'}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
            >
              <Shuffle className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Đổi bảng</span>
            </button>
          )}

          {phase === 'winner' ? (
            <button
              type="button"
              onClick={handleDrop}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-lg shadow-amber-500/25 transition active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Thả lại</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDrop}
              disabled={phase === 'dropping'}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-lg shadow-cyan-500/25 transition active:scale-95 disabled:opacity-60"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{phase === 'dropping' ? 'Đang thả...' : 'Thả Bóng'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Drop position slider */}
      <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900/50 border border-white/5 text-[11px] text-slate-300">
        <span className="shrink-0 font-medium text-cyan-300">Vị trí thả:</span>
        <input
          type="range"
          min={0.05}
          max={0.95}
          step={0.01}
          value={dropSlotRatio}
          onChange={(e) => setDropSlotRatio(Number(e.target.value))}
          disabled={phase === 'dropping'}
          aria-label="Vị trí thả bóng"
          className="flex-1 accent-cyan-400 cursor-pointer disabled:opacity-50"
        />
        <span className="font-sans text-slate-400 w-10 text-right">
          {Math.round(dropSlotRatio * 100)}%
        </span>
      </div>

      {/* Canvas wrapper */}
      <div className="relative rounded-2xl overflow-hidden border border-cyan-500/25 shadow-2xl shadow-cyan-950/50 bg-[#070b18]">
        <canvas
          ref={canvasRef}
          className="w-full h-[360px] sm:h-[460px] md:h-[500px] block"
        />

        {/* Winner overlay pill */}
        {phase === 'winner' && winner && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl bg-slate-950/90 border border-amber-400/60 shadow-2xl shadow-amber-500/25 flex items-center gap-2.5 animate-bounce">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-left">
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                Trúng ô #{winnerBucket + 1}
              </div>
              <div className="text-sm sm:text-base font-extrabold text-white whitespace-nowrap">
                {winner.fullName}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
