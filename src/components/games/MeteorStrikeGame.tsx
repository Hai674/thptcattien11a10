import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Crosshair, Play, RotateCcw, Trophy, Radar } from 'lucide-react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import { getGivenName } from '@/utils/nameUtils';

export interface MiniGameProps {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
  className?: string;
}

type SpeedMode = 'fast' | 'normal' | 'dramatic';

const SPEED_CONFIG: Record<SpeedMode, { label: string; waveDelay: number; lockDelay: number }> = {
  fast: { label: 'Nhanh', waveDelay: 380, lockDelay: 900 },
  normal: { label: 'Chuẩn', waveDelay: 620, lockDelay: 1400 },
  dramatic: { label: 'Kịch tính', waveDelay: 920, lockDelay: 2000 },
};

const CANVAS_W = 860;
const CANVAS_H = 520;
const CX = CANVAS_W / 2;
const CY = CANVAS_H / 2 + 8;

interface Star {
  x: number;
  y: number;
  r: number;
  twinkle: number;
  speed: number;
}

interface NodePos {
  x: number;
  y: number;
  candidate: StudentCandidate;
  alive: boolean;
  dodgedFlash: number;
  targeted: boolean;
  winner: boolean;
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface MeteorBeam {
  active: boolean;
  progress: number; // 0 -> 1
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  impactFlash: number;
}

function playSfx(enabled: boolean | undefined, fn: () => void) {
  if (enabled === false) return;
  try {
    fn();
  } catch {
    // ignore audio failures
  }
}

function layoutOrbitalNodes(candidates: StudentCandidate[]): NodePos[] {
  const n = candidates.length;
  if (n === 0) return [];
  if (n === 1) {
    return [{ x: CX, y: CY, candidate: candidates[0], alive: true, dodgedFlash: 0, targeted: false, winner: false }];
  }

  // Distribute evenly across 1, 2, or 3 elliptical radar rings so nodes never overlap
  let rings: number[];
  if (n <= 12) {
    rings = [n];
  } else if (n <= 26) {
    const inner = Math.floor(n * 0.38);
    rings = [inner, n - inner];
  } else {
    const inner = Math.max(6, Math.floor(n * 0.18));
    const middle = Math.max(10, Math.floor(n * 0.36));
    rings = [inner, middle, n - inner - middle];
  }

  const radii =
    rings.length === 1
      ? [{ rx: 210, ry: 145 }]
      : rings.length === 2
      ? [
          { rx: 145, ry: 95 },
          { rx: 320, ry: 195 },
        ]
      : [
          { rx: 118, ry: 76 },
          { rx: 245, ry: 148 },
          { rx: 375, ry: 214 },
        ];

  const nodes: NodePos[] = [];
  let cursor = 0;
  rings.forEach((count, rIdx) => {
    const { rx, ry } = radii[rIdx];
    const phaseShift = rIdx % 2 === 1 ? Math.PI / count : 0;
    for (let i = 0; i < count && cursor < n; i++) {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2 + phaseShift;
      nodes.push({
        x: CX + Math.cos(angle) * rx,
        y: CY + Math.sin(angle) * ry,
        candidate: candidates[cursor],
        alive: true,
        dodgedFlash: 0,
        targeted: false,
        winner: false,
      });
      cursor++;
    }
  });

  return nodes;
}

export const MeteorStrikeGame: React.FC<MiniGameProps> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef<boolean>(false);

  const starsRef = useRef<Star[]>([]);
  const nodesRef = useRef<NodePos[]>([]);
  const particlesRef = useRef<FxParticle[]>([]);
  const meteorRef = useRef<MeteorBeam>({
    active: false,
    progress: 0,
    startX: 40,
    startY: -40,
    targetX: CX,
    targetY: CY,
    impactFlash: 0,
  });
  const radarAngleRef = useRef<number>(0);
  const reticleRef = useRef<{ x: number; y: number; tx: number; ty: number; active: boolean; locked: boolean }>({
    x: CX,
    y: CY,
    tx: CX,
    ty: CY,
    active: false,
    locked: false,
  });
  const shakeRef = useRef<number>(0);
  const soundEnabledRef = useRef(soundEnabled);
  const onSelectWinnerRef = useRef(onSelectWinner);

  const [speed, setSpeed] = useState<SpeedMode>('normal');
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'impact' | 'winner'>('idle');
  const [aliveCount, setAliveCount] = useState<number>(candidates.length);
  const [winner, setWinner] = useState<StudentCandidate | null>(null);
  const [statusText, setStatusText] = useState<string>('Radar quỹ đạo sẵn sàng quét mục tiêu');

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  const clearTimers = useCallback(() => {
    cancelledRef.current = true;
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const addTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // Init stars once
  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 95; i++) {
      stars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        r: 0.7 + Math.random() * 1.8,
        twinkle: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.03,
      });
    }
    starsRef.current = stars;
  }, []);

  // Reset layout whenever candidates change
  useEffect(() => {
    clearTimers();
    nodesRef.current = layoutOrbitalNodes(candidates);
    particlesRef.current = [];
    meteorRef.current.active = false;
    meteorRef.current.impactFlash = 0;
    reticleRef.current.active = false;
    reticleRef.current.locked = false;
    shakeRef.current = 0;
    setAliveCount(candidates.length);
    setWinner(null);
    setPhase('idle');
    setStatusText(
      candidates.length === 0
        ? 'Chưa có học sinh trong danh sách'
        : `Radar quỹ đạo đang theo dõi ${candidates.length} mục tiêu`
    );
  }, [candidates, clearTimers]);

  const spawnExplosion = (x: number, y: number, color: string, count: number, speedMult = 1) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (1.5 + Math.random() * 4.5) * speedMult;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 24 + Math.random() * 24,
        size: 1.8 + Math.random() * 3.2,
        color,
      });
    }
  };

  const launchStrike = useCallback(() => {
    const nodes = nodesRef.current;
    if (nodes.length === 0) return;

    clearTimers();
    cancelledRef.current = false;

    // Reset all nodes alive
    nodes.forEach((n) => {
      n.alive = true;
      n.dodgedFlash = 0;
      n.targeted = false;
      n.winner = false;
    });
    particlesRef.current = [];
    meteorRef.current.active = false;
    meteorRef.current.impactFlash = 0;
    reticleRef.current.active = true;
    reticleRef.current.locked = false;
    setWinner(null);
    setAliveCount(nodes.length);
    setPhase('scanning');
    playSfx(soundEnabledRef.current, () => cyberAudio.playClick());

    const cfg = SPEED_CONFIG[speed];

    // Pick final winner upfront so elimination waves never remove them
    const winnerIdx = Math.floor(Math.random() * nodes.length);

    const triggerFinalImpact = () => {
      if (cancelledRef.current) return;
      const targetNode = nodes[winnerIdx];
      nodes.forEach((n, i) => {
        n.targeted = i === winnerIdx;
        if (i !== winnerIdx) n.alive = false;
      });
      setAliveCount(1);
      reticleRef.current.tx = targetNode.x;
      reticleRef.current.ty = targetNode.y;
      reticleRef.current.locked = true;
      setStatusText(`ĐÃ KHÓA MỤC TIÊU: ${targetNode.candidate.fullName}`);
      playSfx(soundEnabledRef.current, () => cyberAudio.playTargetLock());

      addTimeout(() => {
        if (cancelledRef.current) return;
        setPhase('impact');
        setStatusText('☄️ THIÊN THẠCH ĐANG LAO XUỐNG...');
        meteorRef.current = {
          active: true,
          progress: 0,
          startX: targetNode.x > CX ? targetNode.x - 320 : targetNode.x + 320,
          startY: -70,
          targetX: targetNode.x,
          targetY: targetNode.y,
          impactFlash: 0,
        };
        playSfx(soundEnabledRef.current, () => cyberAudio.playSirenAlert());

        // Impact hit moment
        addTimeout(() => {
          if (cancelledRef.current) return;
          targetNode.winner = true;
          meteorRef.current.impactFlash = 1;
          shakeRef.current = 14;
          spawnExplosion(targetNode.x, targetNode.y, '#fbbf24', 36, 1.4);
          spawnExplosion(targetNode.x, targetNode.y, '#fb7185', 24, 1.2);
          spawnExplosion(targetNode.x, targetNode.y, '#22d3ee', 20, 1.0);
          setWinner(targetNode.candidate);
          setPhase('winner');
          setStatusText(`Trúng mục tiêu: ${targetNode.candidate.fullName}`);
          playSfx(soundEnabledRef.current, () => cyberAudio.playFanfare());

          try {
            confetti({
              particleCount: 90,
              spread: 80,
              origin: { y: 0.6 },
              colors: ['#fbbf24', '#fb7185', '#22d3ee', '#a78bfa'],
            });
          } catch {
            // ignore confetti errors
          }

          addTimeout(() => {
            if (!cancelledRef.current) {
              onSelectWinnerRef.current(targetNode.candidate);
            }
          }, 1450);
        }, 560);
      }, cfg.lockDelay);
    };

    // Single student edge case
    if (nodes.length === 1) {
      setStatusText('Chỉ còn 1 mục tiêu duy nhất — Khóa tọa độ!');
      triggerFinalImpact();
      return;
    }

    // Elimination waves
    const runWave = () => {
      if (cancelledRef.current) return;
      const aliveOtherIndices: number[] = [];
      nodes.forEach((n, i) => {
        if (n.alive && i !== winnerIdx) aliveOtherIndices.push(i);
      });

      if (aliveOtherIndices.length === 0) {
        triggerFinalImpact();
        return;
      }

      // Sweep reticle across a random alive node before eliminating a batch
      const sweepIdx = aliveOtherIndices[Math.floor(Math.random() * aliveOtherIndices.length)];
      reticleRef.current.tx = nodes[sweepIdx].x;
      reticleRef.current.ty = nodes[sweepIdx].y;

      const batchSize =
        aliveOtherIndices.length > 20
          ? Math.ceil(aliveOtherIndices.length * 0.42)
          : aliveOtherIndices.length > 8
          ? Math.ceil(aliveOtherIndices.length * 0.45)
          : aliveOtherIndices.length > 3
          ? 2
          : 1;

      const shuffled = [...aliveOtherIndices].sort(() => Math.random() - 0.5);
      const removed = shuffled.slice(0, batchSize);
      removed.forEach((idx) => {
        nodes[idx].alive = false;
        nodes[idx].dodgedFlash = 1;
        spawnExplosion(nodes[idx].x, nodes[idx].y, '#38bdf8', 7, 0.7);
      });

      const remaining = nodes.filter((n) => n.alive).length;
      setAliveCount(remaining);
      setStatusText(
        remaining > 1
          ? `Tia laser quét sạch ${removed.length} vị trí — Còn ${remaining} mục tiêu`
          : 'Mục tiêu cuối cùng đã lộ diện!'
      );
      playSfx(soundEnabledRef.current, () =>
        remaining <= 4 ? cyberAudio.playHeartbeat() : cyberAudio.playTick()
      );

      addTimeout(runWave, remaining <= 3 ? cfg.waveDelay * 1.15 : cfg.waveDelay);
    };

    setStatusText('Bắt đầu quét laser quỹ đạo...');
    addTimeout(runWave, 420);
  }, [speed, clearTimers]);

  // Main Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width * dpr));
      const h = Math.max(220, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.6667, 1.8);
      lastTime = now;

      radarAngleRef.current += 0.02 * dt;
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - 0.65 * dt);

      // Move reticle smoothly
      const ret = reticleRef.current;
      if (ret.active) {
        ret.x += (ret.tx - ret.x) * Math.min(1, 0.22 * dt);
        ret.y += (ret.ty - ret.y) * Math.min(1, 0.22 * dt);
      }

      // Advance meteor beam
      const meteor = meteorRef.current;
      if (meteor.active && meteor.progress < 1) {
        meteor.progress = Math.min(1, meteor.progress + 0.032 * dt);
      }
      if (meteor.impactFlash > 0) {
        meteor.impactFlash = Math.max(0, meteor.impactFlash - 0.03 * dt);
      }

      // Particles update
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        if (p.life >= p.maxLife) particlesRef.current.splice(i, 1);
      }

      // --- Draw ---
      ctx.save();
      ctx.scale(canvas.width / CANVAS_W, canvas.height / CANVAS_H);

      if (shakeRef.current > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current,
          (Math.random() - 0.5) * shakeRef.current
        );
      }

      // Deep space background
      const bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 480);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#070b18');
      bg.addColorStop(1, '#02040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Twinkling starfield
      for (const s of starsRef.current) {
        s.twinkle += s.speed * dt;
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(s.twinkle));
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Orbital radar rings
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.lineWidth = 1.2;
      [
        { rx: 118, ry: 76 },
        { rx: 245, ry: 148 },
        { rx: 375, ry: 214 },
      ].forEach(({ rx, ry }) => {
        ctx.beginPath();
        ctx.ellipse(CX, CY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Radar crosshair lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.beginPath();
      ctx.moveTo(CX - 400, CY);
      ctx.lineTo(CX + 400, CY);
      ctx.moveTo(CX, CY - 230);
      ctx.lineTo(CX, CY + 230);
      ctx.stroke();

      // Rotating radar sweep cone
      ctx.translate(CX, CY);
      ctx.rotate(radarAngleRef.current);
      const sweepGrad = ctx.createLinearGradient(0, 0, 260, -80);
      sweepGrad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
      sweepGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 390, -0.32, 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Draw student nodes
      const nodes = nodesRef.current;
      const fontSize = nodes.length > 28 ? 10 : nodes.length > 14 ? 11.5 : 13;

      for (const n of nodes) {
        if (n.dodgedFlash > 0) n.dodgedFlash = Math.max(0, n.dodgedFlash - 0.04 * dt);

        ctx.save();
        const label = getGivenName(n.candidate.fullName) || n.candidate.fullName;

        if (n.winner) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 24;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(n.x, n.y, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 20 + Math.sin(now * 0.01) * 4, 0, Math.PI * 2);
          ctx.stroke();
        } else if (n.alive) {
          ctx.shadowColor = n.targeted ? '#ef4444' : '#22d3ee';
          ctx.shadowBlur = n.targeted ? 18 : 8;
          ctx.fillStyle = n.targeted ? '#fb7185' : '#22d3ee';
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.targeted ? 8.5 : 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = 0.25 + n.dodgedFlash * 0.5;
          ctx.fillStyle = n.dodgedFlash > 0.1 ? '#38bdf8' : '#475569';
          ctx.beginPath();
          ctx.arc(n.x, n.y, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Name pill text
        ctx.font = `${n.winner || n.targeted ? 800 : 600} ${n.winner ? fontSize + 3 : fontSize}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = n.winner ? '#fef08a' : n.targeted ? '#fecdd3' : n.alive ? '#e2e8f0' : 'rgba(148,163,184,0.45)';
        ctx.fillText(label, n.x, n.y + (n.winner ? 18 : 10));
        ctx.restore();
      }

      // Draw laser reticle
      if (ret.active) {
        ctx.save();
        ctx.strokeStyle = ret.locked ? '#fb7185' : '#22d3ee';
        ctx.lineWidth = ret.locked ? 2.5 : 1.6;
        ctx.shadowColor = ret.locked ? '#ef4444' : '#22d3ee';
        ctx.shadowBlur = 12;
        const rad = ret.locked ? 22 + Math.sin(now * 0.018) * 3 : 20;
        ctx.beginPath();
        ctx.arc(ret.x, ret.y, rad, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(ret.x - rad - 8, ret.y);
        ctx.lineTo(ret.x - rad + 5, ret.y);
        ctx.moveTo(ret.x + rad - 5, ret.y);
        ctx.lineTo(ret.x + rad + 8, ret.y);
        ctx.moveTo(ret.x, ret.y - rad - 8);
        ctx.lineTo(ret.x, ret.y - rad + 5);
        ctx.moveTo(ret.x, ret.y + rad - 5);
        ctx.lineTo(ret.x, ret.y + rad + 8);
        ctx.stroke();
        ctx.restore();
      }

      // Draw meteor impact beam
      if (meteor.active) {
        const curX = meteor.startX + (meteor.targetX - meteor.startX) * meteor.progress;
        const curY = meteor.startY + (meteor.targetY - meteor.startY) * meteor.progress;

        // Fiery trail
        const trailGrad = ctx.createLinearGradient(meteor.startX, meteor.startY, curX, curY);
        trailGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
        trailGrad.addColorStop(0.7, 'rgba(249, 115, 22, 0.75)');
        trailGrad.addColorStop(1, '#fef08a');

        ctx.save();
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 10 * (1 - meteor.progress * 0.35);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(meteor.startX, meteor.startY);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        if (meteor.progress < 1) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(curX, curY, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Impact flash shockwave
      if (meteor.impactFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = meteor.impactFlash;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          meteor.targetX,
          meteor.targetY,
          (1 - meteor.impactFlash) * 180 + 18,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        ctx.fillStyle = `rgba(254, 240, 138, ${meteor.impactFlash * 0.25})`;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      // FX particles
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

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      clearTimers();
      ro.disconnect();
    };
  }, [clearTimers]);

  if (candidates.length === 0) {
    return (
      <div
        className={`w-full max-w-4xl mx-auto p-8 rounded-2xl border border-white/10 bg-slate-900/70 text-center space-y-2 ${className}`}
      >
        <Radar className="w-8 h-8 mx-auto text-cyan-400/70" />
        <p className="text-sm font-semibold text-slate-200">Chưa có học sinh trong danh sách</p>
        <p className="text-xs text-slate-400">Hãy thêm ít nhất 1 học sinh để khởi chạy Thiên Thạch Chọn Người.</p>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-5xl mx-auto space-y-3 ${className}`}>
      {/* Control header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl bg-slate-900/75 border border-rose-500/25 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500/25 to-amber-500/25 border border-rose-400/35 flex items-center justify-center shrink-0">
            <Crosshair className={`w-5 h-5 text-rose-400 ${phase === 'scanning' ? 'animate-spin' : ''}`} />
          </div>
          <div className="text-left min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              Thiên Thạch Chọn Người
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {statusText} • Còn <span className="text-cyan-300 font-bold">{aliveCount}</span>/{candidates.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-xl bg-slate-950/70 p-0.5 border border-white/10">
            {(Object.keys(SPEED_CONFIG) as SpeedMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                disabled={phase === 'scanning' || phase === 'impact'}
                onClick={() => setSpeed(mode)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  speed === mode
                    ? 'bg-rose-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                } disabled:opacity-50`}
              >
                {SPEED_CONFIG[mode].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={launchStrike}
            disabled={phase === 'scanning' || phase === 'impact'}
            className={`px-4 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-lg transition active:scale-95 disabled:opacity-60 ${
              phase === 'winner'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-amber-500/25'
                : 'bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 text-white shadow-rose-500/25'
            }`}
          >
            {phase === 'winner' ? (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>Bắn lại</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {phase === 'scanning'
                    ? 'Đang quét...'
                    : phase === 'impact'
                    ? 'Đang phóng...'
                    : 'Phóng Thiên Thạch'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Orbital radar canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-cyan-500/25 shadow-2xl shadow-slate-950/70 bg-[#02040a]">
        <canvas
          ref={canvasRef}
          className="w-full h-[360px] sm:h-[460px] md:h-[500px] block"
        />

        {phase === 'winner' && winner && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl bg-slate-950/90 border border-amber-400/60 shadow-2xl shadow-amber-500/30 flex items-center gap-2.5 animate-bounce">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-left">
              <div className="text-[10px] uppercase tracking-wider text-rose-300 font-bold">
                Thiên thạch khóa trúng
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
