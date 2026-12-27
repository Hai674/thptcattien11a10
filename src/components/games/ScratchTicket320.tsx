// Lucian UX/UI Prompt #320 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#320
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { cyberAudio } from '@/utils/cyberAudio';
import './ScratchTicket320.css';

interface ScratchTicket320Props {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
}

const CANVAS_W = 240;
const CANVAS_H = 150;
const CLASS_PERKS = [
  'Vé Sao Đỏ 11A10',
  'Đặc quyền Phát Biểu',
  'Ngôi Sao May Mắn',
  'Thử Thách Cực Cháy',
];
const CONFETTI_COLORS = ['#FF6B6B', '#FCC419', '#51CF66', '#4DABF7', '#CC5DE8'];

export const ScratchTicket320: React.FC<ScratchTicket320Props> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const ticketRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [scratchedPct, setScratchedPct] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [ticketStudent, setTicketStudent] = useState<StudentCandidate | null>(
    () => candidates[0] || null
  );
  const [perkLabel, setPerkLabel] = useState(CLASS_PERKS[0]);

  const doneRef = useRef(false);
  const downRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const moveCounterRef = useRef(0);
  const roundRef = useRef(0);
  const currentWinnerRef = useRef<StudentCandidate | null>(candidates[0] || null);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);
  const winnerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const prefersReducedMotion = useCallback(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const drawFoil = useCallback((mode: 'source-over' | 'source-atop' = 'source-over') => {
    const cv = canvasRef.current;
    if (!cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    const s = getComputedStyle(cv);
    cx.globalCompositeOperation = mode;

    const g = cx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    g.addColorStop(0, s.borderTopColor || '#CED4DA');
    g.addColorStop(0.45, s.borderRightColor || '#F1F3F5');
    g.addColorStop(0.55, s.borderBottomColor || '#ADB5BD');
    g.addColorStop(1, s.borderLeftColor || '#DEE2E6');
    cx.fillStyle = g;
    cx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    cx.fillStyle = s.textDecorationColor || 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 260; i++) {
      cx.fillRect(Math.random() * CANVAS_W, Math.random() * CANVAS_H, 1.2, 1.2);
    }

    cx.strokeStyle = 'rgba(134, 142, 150, 0.35)';
    cx.lineWidth = 1;
    for (let k = -CANVAS_H; k < CANVAS_W; k += 9) {
      cx.beginPath();
      cx.moveTo(k, 0);
      cx.lineTo(k + CANVAS_H, CANVAS_H);
      cx.stroke();
    }

    cx.fillStyle = s.color || '#868E96';
    cx.font = '800 15px system-ui, -apple-system, sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText('Cào lớp bạc tại đây', CANVAS_W / 2, CANVAS_H / 2);
    cx.globalCompositeOperation = 'source-over';
  }, []);

  const coverTicket = useCallback(() => {
    if (winnerTimerRef.current) {
      window.clearTimeout(winnerTimerRef.current);
      winnerTimerRef.current = null;
    }
    doneRef.current = false;
    downRef.current = false;
    moveCounterRef.current = 0;
    setIsRevealed(false);
    setScratchedPct(0);

    const chosen =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : null;
    currentWinnerRef.current = chosen;
    setTicketStudent(chosen);
    setPerkLabel(CLASS_PERKS[roundRef.current % CLASS_PERKS.length]);

    const cv = canvasRef.current;
    if (cv) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = CANVAS_W * dpr;
      cv.height = CANVAS_H * dpr;
      const cx = cv.getContext('2d');
      if (cx) {
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      drawFoil('source-over');
    }
  }, [candidates, drawFoil]);

  // Khởi tạo thẻ cào khi danh sách sẵn sàng
  useEffect(() => {
    coverTicket();
    return () => {
      if (winnerTimerRef.current) window.clearTimeout(winnerTimerRef.current);
    };
  }, [coverTicket]);

  // Tự vẽ lại lớp phủ bạc khi người dùng đổi Light / Dark theme
  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (!doneRef.current) {
        drawFoil('source-atop');
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [drawFoil]);

  const spawnFlake = (x: number, y: number) => {
    const tk = ticketRef.current;
    if (!tk) return;
    const el = document.createElement('i');
    el.style.cssText =
      `position:absolute;left:${x + 20}px;top:${y + 60}px;width:3px;height:3px;` +
      'border-radius:1px;pointer-events:none;transition:transform .7s ease-in,opacity .7s';
    tk.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(${((Math.random() - 0.5) * 40).toFixed(0)}px,${(
        30 +
        Math.random() * 40
      ).toFixed(0)}px) rotate(200deg)`;
      el.style.opacity = '0';
    });
    window.setTimeout(() => el.remove(), 750);
  };

  const scratchStroke = (x0: number, y0: number, x1: number, y1: number) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    cx.globalCompositeOperation = 'destination-out';
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.lineWidth = 26;
    cx.beginPath();
    cx.moveTo(x0, y0);
    cx.lineTo(x1, y1);
    cx.stroke();

    for (let i = 0; i < 4; i++) {
      const t = Math.random();
      const r = 2 + Math.random() * 5;
      cx.beginPath();
      cx.arc(
        x0 + (x1 - x0) * t + (Math.random() - 0.5) * 30,
        y0 + (y1 - y0) * t + (Math.random() - 0.5) * 30,
        r,
        0,
        6.2832
      );
      cx.fill();
    }

    if (!prefersReducedMotion()) {
      for (let f = 0; f < 3; f++) {
        spawnFlake(x1, y1);
      }
    }
  };

  const getScratchedRatio = () => {
    const cv = canvasRef.current;
    if (!cv) return 0;
    const cx = cv.getContext('2d');
    if (!cx) return 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const data = cx.getImageData(0, 0, cv.width, cv.height).data;
    const step = Math.max(4, Math.floor(8 * dpr));
    let total = 0;
    let cleared = 0;
    for (let y = 0; y < cv.height; y += step) {
      for (let x = 0; x < cv.width; x += step) {
        total++;
        if (data[(y * cv.width + x) * 4 + 3] < 40) cleared++;
      }
    }
    return total > 0 ? cleared / total : 0;
  };

  const reveal = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setIsRevealed(true);
    setScratchedPct(100);

    if (soundEnabledRef.current) cyberAudio.playTick();

    if (!prefersReducedMotion() && rootRef.current) {
      for (let i = 0; i < 26; i++) {
        const c = document.createElement('span');
        c.className = 'u320-cf';
        const a = Math.random() * 6.2832;
        const d = 60 + Math.random() * 110;
        c.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        c.style.setProperty('--dx', `${(Math.cos(a) * d).toFixed(0)}px`);
        c.style.setProperty('--dy', `${(Math.sin(a) * d - 40).toFixed(0)}px`);
        c.style.setProperty('--r', `${(Math.random() * 720).toFixed(0)}deg`);
        rootRef.current.appendChild(c);
        window.setTimeout(() => c.remove(), 1300);
      }
    }

    const winner = currentWinnerRef.current;
    if (winner) {
      if (winnerTimerRef.current) window.clearTimeout(winnerTimerRef.current);
      const delay = prefersReducedMotion() ? 60 : 900;
      winnerTimerRef.current = window.setTimeout(() => {
        onSelectWinnerRef.current(winner);
      }, delay);
    }
  }, [prefersReducedMotion]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return { x: 0, y: 0 };
    const r = cv.getBoundingClientRect();
    const scaleX = CANVAS_W / (r.width || 1);
    const scaleY = CANVAS_H / (r.height || 1);
    return {
      x: (e.clientX - r.left) * scaleX,
      y: (e.clientY - r.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (doneRef.current) return;
    downRef.current = true;
    const pt = getLocalCoords(e);
    lastPointRef.current = pt;
    scratchStroke(pt.x, pt.y, pt.x + 0.1, pt.y);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!downRef.current || doneRef.current || !lastPointRef.current) return;
    const pt = getLocalCoords(e);
    scratchStroke(lastPointRef.current.x, lastPointRef.current.y, pt.x, pt.y);
    lastPointRef.current = pt;
    if (++moveCounterRef.current % 4 === 0) {
      const r = getScratchedRatio();
      setScratchedPct(Math.round(r * 100));
      if (r > 0.55) reveal();
    }
  };

  const handlePointerUp = () => {
    if (!downRef.current) return;
    downRef.current = false;
    if (!doneRef.current) {
      const r = getScratchedRatio();
      setScratchedPct(Math.round(r * 100));
      if (r > 0.55) reveal();
    }
  };

  const handleNewTicket = () => {
    roundRef.current += 1;
    coverTicket();
    if (soundEnabled) cyberAudio.playClick();
  };

  return (
    <div className="u320" ref={rootRef}>
      <div className="u320-tk" ref={ticketRef}>
        <div className="u320-tt">THẺ CÀO MAY MẮN 11A10</div>
        <div className={`u320-pz${isRevealed ? ' is-pop' : ''}`} aria-live="polite">
          <b>{ticketStudent ? ticketStudent.fullName : 'Chưa có học sinh'}</b>
          <span>
            {ticketStudent
              ? `${ticketStudent.role || 'Học sinh 11A10'} • ${perkLabel}`
              : 'Vui lòng bổ sung danh sách lớp'}
          </span>
        </div>
        <canvas
          ref={canvasRef}
          className={`u320-cv${isRevealed ? ' is-gone' : ''}`}
          tabIndex={0}
          role="button"
          aria-label="Vùng cào thẻ bạc, kéo để cào hoặc nhấn Enter để mở ngay"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTransitionEnd={(e) => {
            if (e.propertyName === 'color' && !doneRef.current) {
              drawFoil('source-atop');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!doneRef.current) reveal();
            }
          }}
        />
      </div>
      <div className="u320-ft">
        <span className="u320-pc">Đã cào {scratchedPct}%</span>
        <button type="button" className="u320-new" onClick={handleNewTicket}>
          Thẻ mới
        </button>
      </div>
    </div>
  );
};

export default ScratchTicket320;
