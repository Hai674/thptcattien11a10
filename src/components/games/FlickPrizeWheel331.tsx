// Lucian UX/UI Prompt #331 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#331
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { StudentCandidate } from '@/data/classDefaultStudents';
import { getGivenName } from '@/utils/nameUtils';
import { cyberAudio } from '@/utils/cyberAudio';
import './FlickPrizeWheel331.css';

interface FlickPrizeWheel331Props {
  candidates: StudentCandidate[];
  onSelectWinner: (winner: StudentCandidate) => void;
  soundEnabled?: boolean;
}

const SLICE_COUNT = 8;
const WHEEL_RADIUS = 112;
const SLICE_COLORS = [
  '#FF6B6B',
  '#495057',
  '#FCC419',
  '#51CF66',
  '#868E96',
  '#4DABF7',
  '#F783AC',
  '#9775FA',
];

function pickEightCandidates(pool: StudentCandidate[], seedOffset: number): StudentCandidate[] {
  if (pool.length === 0) return [];
  const shuffled = [...pool];
  // Fisher-Yates deterministic-ish per shuffle click so each batch feels fresh
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picked: StudentCandidate[] = [];
  for (let i = 0; i < SLICE_COUNT; i++) {
    picked.push(shuffled[(i + seedOffset) % shuffled.length]);
  }
  return picked;
}

export const FlickPrizeWheel331: React.FC<FlickPrizeWheel331Props> = ({
  candidates,
  onSelectWinner,
  soundEnabled = true,
}) => {
  const [shuffleTick, setShuffleTick] = useState(0);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [pointerFlap, setPointerFlap] = useState(0);
  const [winningIndex, setWinningIndex] = useState<number | null>(null);
  const [resultText, setResultText] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);

  const wheelRef = useRef<HTMLDivElement>(null);
  const angRef = useRef(0);
  const velRef = useRef(0);
  const flapRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const spinningRef = useRef(false);
  const lastSegRef = useRef(0);
  const dragRef = useRef<{ la: number; hist: [number, number][] } | null>(null);
  const winnerTimerRef = useRef<number | null>(null);

  const wheelSlices = useMemo(
    () => pickEightCandidates(candidates, shuffleTick),
    [candidates, shuffleTick]
  );

  const slicesRef = useRef(wheelSlices);
  const onSelectWinnerRef = useRef(onSelectWinner);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    slicesRef.current = wheelSlices;
  }, [wheelSlices]);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (winnerTimerRef.current) window.clearTimeout(winnerTimerRef.current);
    };
  }, []);

  const prefersReducedMotion = useCallback(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const getIndexUnderPointer = useCallback((ang: number) => {
    const normalized = ((-ang % 360) + 360) % 360;
    return Math.floor(normalized / (360 / SLICE_COUNT)) % SLICE_COUNT;
  }, []);

  const finishSpin = useCallback(() => {
    const idx = getIndexUnderPointer(angRef.current);
    const chosen = slicesRef.current[idx];
    setWinningIndex(idx);
    setIsSpinning(false);

    if (chosen) {
      setResultText(`Kết quả: ${chosen.fullName}`);
      if (winnerTimerRef.current) window.clearTimeout(winnerTimerRef.current);
      const delay = prefersReducedMotion() ? 60 : 850;
      winnerTimerRef.current = window.setTimeout(() => {
        onSelectWinnerRef.current(chosen);
      }, delay);
    }
  }, [getIndexUnderPointer, prefersReducedMotion]);

  const frame = useCallback(
    (now: number) => {
      rafRef.current = 0;
      const dt = Math.min(0.033, Math.max(0, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      if (!dragRef.current) {
        velRef.current *= Math.pow(0.42, dt);
        if (Math.abs(velRef.current) < 260) {
          velRef.current -= Math.sign(velRef.current) * 60 * dt;
        }
        angRef.current += velRef.current * dt;
      }

      const seg = Math.floor(angRef.current / (360 / SLICE_COUNT));
      if (seg !== lastSegRef.current) {
        const speedBoost = Math.min(28, 8 + Math.abs(velRef.current) / 40);
        flapRef.current = Math.max(
          -28,
          Math.min(28, -Math.sign(velRef.current || 1) * speedBoost)
        );
        lastSegRef.current = seg;
        if (soundEnabledRef.current && (spinningRef.current || dragRef.current)) {
          cyberAudio.playTick();
        }
      }

      flapRef.current *= Math.pow(0.0005, dt);
      setWheelAngle(angRef.current);
      setPointerFlap(flapRef.current);

      if (!dragRef.current && spinningRef.current && Math.abs(velRef.current) < 6) {
        spinningRef.current = false;
        velRef.current = 0;
        finishSpin();
      }

      if (dragRef.current || spinningRef.current || Math.abs(flapRef.current) > 0.3) {
        rafRef.current = requestAnimationFrame(frame);
      }
    },
    [finishSpin]
  );

  const kick = useCallback(() => {
    if (!rafRef.current) {
      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(frame);
    }
  }, [frame]);

  const startSpin = useCallback(
    (initialVel: number) => {
      if (slicesRef.current.length === 0) return;
      if (winnerTimerRef.current) {
        window.clearTimeout(winnerTimerRef.current);
        winnerTimerRef.current = null;
      }
      setWinningIndex(null);
      setResultText('');

      if (prefersReducedMotion()) {
        angRef.current += Math.sign(initialVel || 1) * (720 + Math.random() * 360);
        setWheelAngle(angRef.current);
        setPointerFlap(0);
        finishSpin();
        return;
      }

      velRef.current = initialVel;
      spinningRef.current = true;
      setIsSpinning(true);
      kick();
    },
    [finishSpin, kick, prefersReducedMotion]
  );

  const angleAtPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - (rect.top + rect.height / 2),
        e.clientX - (rect.left + rect.width / 2)
      ) *
        180) /
      Math.PI
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (slicesRef.current.length === 0) return;
    if (winnerTimerRef.current) {
      window.clearTimeout(winnerTimerRef.current);
      winnerTimerRef.current = null;
    }
    dragRef.current = {
      la: angleAtPointer(e),
      hist: [[performance.now(), angRef.current]],
    };
    spinningRef.current = false;
    setIsSpinning(false);
    velRef.current = 0;
    setWinningIndex(null);
    setResultText('');
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues
    }
    kick();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const a = angleAtPointer(e);
    let d = a - drag.la;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    drag.la = a;
    angRef.current += d;
    drag.hist.push([performance.now(), angRef.current]);
    if (drag.hist.length > 40) drag.hist.shift();
    if (prefersReducedMotion()) {
      setWheelAngle(angRef.current);
    }
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const h2 = drag.hist;
    const now = performance.now();
    let j = h2.length - 1;
    while (j > 0 && now - h2[j][0] < 120) j--;
    const v = (angRef.current - h2[j][1]) / Math.max(0.05, (now - h2[j][0]) / 1000);
    dragRef.current = null;
    if (Math.abs(v) > 120) {
      startSpin(Math.max(-1800, Math.min(1800, v * 1.3)));
    } else {
      kick();
    }
  };

  const handleWheelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !isSpinning) {
      e.preventDefault();
      startSpin(900 + Math.random() * 500);
    }
  };

  const handleReshuffle = () => {
    if (isSpinning) return;
    setWinningIndex(null);
    setResultText('');
    setShuffleTick((t) => t + 1);
    if (soundEnabled) cyberAudio.playClick();
  };

  const sliceData = useMemo(() => {
    const givenCounts = new Map<string, number>();
    wheelSlices.forEach((st) => {
      if (!st) return;
      const g = getGivenName(st.fullName);
      givenCounts.set(g, (givenCounts.get(g) || 0) + 1);
    });

    const firstPass = wheelSlices.map((st, idx) => {
      if (!st) return `Ô ${idx + 1}`;
      const g = getGivenName(st.fullName);
      if ((givenCounts.get(g) || 0) <= 1) return g;
      const parts = st.fullName.trim().split(/\s+/);
      return parts.length >= 2 ? `${parts[parts.length - 2].charAt(0)}. ${g}` : g;
    });

    const passCounts = new Map<string, number>();
    firstPass.forEach((lbl) => passCounts.set(lbl, (passCounts.get(lbl) || 0) + 1));

    const pass2 = wheelSlices.map((st, idx) => {
      const lbl = firstPass[idx];
      if (!st || (passCounts.get(lbl) || 0) <= 1) return lbl;
      const parts = st.fullName.trim().split(/\s+/);
      const g = getGivenName(st.fullName);
      if (parts.length >= 3) {
        return `${parts[0].charAt(0)}.${parts[parts.length - 2].slice(0, 2)} ${g}`;
      }
      return parts.length >= 2 ? `${parts[0].charAt(0)}.${g}` : g;
    });

    const pass2Counts = new Map<string, number>();
    pass2.forEach((lbl) => pass2Counts.set(lbl, (pass2Counts.get(lbl) || 0) + 1));

    return Array.from({ length: SLICE_COUNT }, (_, i) => {
      const a0 = (i / SLICE_COUNT) * 2 * Math.PI - Math.PI / 2;
      const a1 = ((i + 1) / SLICE_COUNT) * 2 * Math.PI - Math.PI / 2;
      const am = (a0 + a1) / 2;
      const x0 = (Math.cos(a0) * WHEEL_RADIUS).toFixed(2);
      const y0 = (Math.sin(a0) * WHEEL_RADIUS).toFixed(2);
      const x1 = (Math.cos(a1) * WHEEL_RADIUS).toFixed(2);
      const y1 = (Math.sin(a1) * WHEEL_RADIUS).toFixed(2);
      let rawName = pass2[i];
      if ((pass2Counts.get(rawName) || 0) > 1) {
        rawName = `${rawName.slice(0, 6)}#${i + 1}`;
      }
      const shortLabel = rawName.length > 10 ? `${rawName.slice(0, 9)}…` : rawName;
      return {
        i,
        pathD: `M0 0 L${x0} ${y0} A${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 0 1 ${x1} ${y1} Z`,
        color: SLICE_COLORS[i],
        textAngle: ((am * 180) / Math.PI + 90).toFixed(2),
        dotX: (Math.cos(a0) * (WHEEL_RADIUS - 6)).toFixed(2),
        dotY: (Math.sin(a0) * (WHEEL_RADIUS - 6)).toFixed(2),
        label: shortLabel,
      };
    });
  }, [wheelSlices]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="u331">
        <div
          ref={wheelRef}
          className="u331-wh"
          role="button"
          tabIndex={0}
          aria-label="Vòng quay thưởng 8 ô lớp 11A10, kéo để vuốt quay hoặc nhấn Enter/Space"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleWheelKeyDown}
        >
          <svg viewBox="-120 -120 240 240" aria-hidden="true">
            <g transform={`rotate(${wheelAngle.toFixed(2)})`}>
              {sliceData.map((slice) => {
                const sliceStyle: React.CSSProperties | undefined =
                  winningIndex === null
                    ? undefined
                    : {
                        filter:
                          winningIndex === slice.i
                            ? 'brightness(1.25) drop-shadow(0 0 6px #fff)'
                            : 'brightness(0.75)',
                      };
                return (
                  <React.Fragment key={slice.i}>
                    <path
                      className="u331-s"
                      d={slice.pathD}
                      fill={slice.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                      style={sliceStyle}
                    />
                    <text
                      transform={`rotate(${slice.textAngle}) translate(0 -74)`}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="900"
                      fill="#ffffff"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {slice.label}
                    </text>
                  </React.Fragment>
                );
              })}

              {sliceData.map((slice) => (
                <circle
                  key={`dot-${slice.i}`}
                  cx={slice.dotX}
                  cy={slice.dotY}
                  r="3"
                  fill="#FFF3BF"
                />
              ))}

              <circle r={WHEEL_RADIUS + 4} fill="none" stroke="#FFD43B" strokeWidth="8" />
              <circle r="22" fill="#ffffff" />
              <circle r="12" fill="#FCC419" />
            </g>
          </svg>
        </div>

        <svg
          className="u331-pt"
          viewBox="0 0 26 36"
          aria-hidden="true"
          style={{ transform: `rotate(${pointerFlap.toFixed(1)}deg)` }}
        >
          <circle cx="13" cy="8" r="7" fill="#F8F9FA" />
          <path d="M5 10 L13 34 L21 10 Z" fill="#F8F9FA" />
          <circle cx="13" cy="8" r="3" fill="#FA5252" />
        </svg>

        <div className="u331-ft">
          <button
            type="button"
            className="u331-go"
            disabled={isSpinning || wheelSlices.length === 0}
            onClick={() => startSpin(900 + Math.random() * 500)}
          >
            Quay ngay
          </button>
          <div className={`u331-rs${resultText ? ' is-on' : ''}`} aria-live="polite">
            {resultText}
          </div>
        </div>
      </div>

      {candidates.length > SLICE_COUNT && (
        <button
          type="button"
          onClick={handleReshuffle}
          disabled={isSpinning}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-amber-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Đổi 8 bạn khác trên vòng quay ({candidates.length} sẵn sàng)</span>
        </button>
      )}
    </div>
  );
};

export default FlickPrizeWheel331;
