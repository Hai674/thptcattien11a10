import React, { useEffect, useRef, useState } from "react";
import { Maximize2, RotateCcw, Volume2, VolumeX, Users, HelpCircle } from "lucide-react";

export interface UfoStudent {
  id: string;
  fullName: string;
  role?: string;
  group?: string;
}

interface UfoAbductionGameProps {
  candidates: UfoStudent[];
  onSelectWinner: (winner: UfoStudent) => void;
  className?: string;
}

const SPOTS = [
  [8, 47], [19, 50], [31, 48], [45, 50], [59, 48], [72, 50], [86, 48], [96, 51],
  [5, 65], [16, 68], [27, 63], [38, 70], [50, 65], [62, 69], [73, 64], [84, 69], [95, 65],
  [10, 82], [21, 86], [32, 80], [44, 87], [55, 81], [67, 86], [78, 81], [90, 86],
  [4, 95], [16, 98], [28, 94], [40, 99], [52, 94], [64, 98], [76, 94], [88, 98], [98, 94],
] as const;
const SHIRTS = ["#f1e8d1", "#e7d8c2", "#d8e6db", "#f4e4cc", "#e4d8ed", "#d3e2e8"];

export const UfoAbductionGame: React.FC<UfoAbductionGameProps> = ({ candidates, onSelectWinner, className = "" }) => {
  const [absentIds, setAbsentIds] = useState<string[]>([]);
  const [winner, setWinner] = useState<UfoStudent | null>(null);
  const [phase, setPhase] = useState<"idle" | "scanning" | "abducting" | "captured">("idle");
  const [progress, setProgress] = useState(0);
  const [sound, setSound] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const available = candidates.filter((student) => !absentIds.includes(student.id));

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const start = () => {
    if (phase !== "idle" || available.length === 0) return;
    const chosen = available[Math.floor(Math.random() * available.length)];
    setWinner(chosen);
    setProgress(0);
    setPhase("scanning");
    timers.current.push(window.setTimeout(() => {
      setPhase("abducting");
      let value = 0;
      const lift = window.setInterval(() => {
        value = Math.min(100, value + 2.5);
        setProgress(value);
        if (value >= 100) {
          window.clearInterval(lift);
          setPhase("captured");
          timers.current.push(window.setTimeout(() => onSelectWinner(chosen), 650));
        }
      }, 45);
    }, 1900));
  };

  const reset = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setWinner(null);
    setProgress(0);
    setPhase("idle");
  };

  const toggleFullscreen = () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current.requestFullscreen?.();
  };

  return (
    <div className={`w-full max-w-6xl mx-auto overflow-hidden rounded-2xl bg-[#f7f7ee] text-[#42634b] shadow-2xl ${className}`}>
      <style>{`
        @keyframes snow-fall { from { transform: translateY(-30px); } to { transform: translateY(1220px); } }
        @keyframes lamp-glow { 50% { opacity: .45; } }
        @keyframes ufo-hover { 50% { translate: 0 -7px; } }
        @keyframes beam-pulse { 50% { opacity: .58; } }
        @keyframes walk { 50% { transform: translateY(-3px); } }
        .ufo-snow { animation: snow-fall linear infinite; }
        .ufo-student { transition: left 2s cubic-bezier(.45,.02,.22,1), top 2s cubic-bezier(.45,.02,.22,1), transform 2s ease, opacity 2s ease; }
      `}</style>
      <div className="flex items-center justify-between gap-3 border-b border-[#e4e6d8] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 font-extrabold tracking-wide"><span className="text-2xl">🛸</span><span>UFO GỌI TÊN</span></div>
        <div className="rounded-xl border border-[#d6dfc9] bg-white/70 px-4 py-2 font-bold">🇻🇳 VI</div>
        <span className="hidden text-sm font-bold text-[#91a08e] sm:block">LỚP 11A10</span>
      </div>

      <div ref={stageRef} className="relative isolate h-[min(76vh,920px)] min-h-[590px] overflow-hidden bg-[#182746] sm:min-h-[680px]">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="night-sky" x2="0" y2="1"><stop stopColor="#17264d"/><stop offset=".62" stopColor="#566b91"/><stop offset="1" stopColor="#a9b5b4"/></linearGradient>
            <linearGradient id="school-wall" x2="0" y2="1"><stop stopColor="#e5d7c3"/><stop offset="1" stopColor="#b8aa96"/></linearGradient>
            <linearGradient id="road" x2="0" y2="1"><stop stopColor="#777e80"/><stop offset="1" stopColor="#444d58"/></linearGradient>
            <radialGradient id="window-light"><stop stopColor="#ffe9a3"/><stop offset="1" stopColor="#e9a94f"/></radialGradient>
            <linearGradient id="beam" x2="0" y2="1"><stop stopColor="#fff9bb" stopOpacity=".72"/><stop offset="1" stopColor="#e4f3ff" stopOpacity=".05"/></linearGradient>
          </defs>
          <rect width="900" height="1200" fill="url(#night-sky)"/>
          {Array.from({ length: 75 }, (_, i) => <circle key={i} cx={(i * 127 + 41) % 900} cy={(i * 83 + 17) % 430} r={i % 5 === 0 ? 3 : 1.7} fill="#fff" opacity={i % 3 === 0 ? ".8" : ".48"}/>) }
          <path d="M0 465 100 380 205 444 305 365 420 450 520 374 640 444 760 366 900 455V620H0Z" fill="#34466d" opacity=".8"/>
          <path d="M0 560 130 455 220 510 350 430 470 530 620 440 770 525 900 440V700H0Z" fill="#536584" opacity=".75"/>
          {/* Christmas school and neighboring shop fronts */}
          <path d="M0 680 160 604 160 1080H0Z" fill="#b2a593"/><path d="M0 680 160 604 160 674 0 750Z" fill="#7f253b"/>
          <path d="M740 615 900 680V1080H740Z" fill="#b5a895"/><path d="m740 615 160 65v70l-160-62Z" fill="#7c2638"/>
          <path d="M140 550 450 438 760 550V1080H140Z" fill="url(#school-wall)" stroke="#d5c7b3" strokeWidth="9"/>
          <path d="m112 558 338-144 338 144-17 26-321-120-321 120Z" fill="#6e2539" stroke="#d8dfe3" strokeWidth="12" strokeLinejoin="round"/>
          <path d="M381 500 450 420l69 80" fill="none" stroke="#f3eee1" strokeWidth="13" strokeLinecap="round"/>
          <rect x="402" y="479" width="96" height="100" rx="8" fill="url(#window-light)" stroke="#765c4d" strokeWidth="8"/><path d="M450 483v92m-44-48h88" stroke="#775947" strokeWidth="7"/>
          {[190,300,600,710].map((x) => <g key={x}><rect x={x} y="645" width="74" height="108" rx="7" fill="url(#window-light)" stroke="#6e5147" strokeWidth="8"/><path d={`M${x+37} 650v98m-33-49h66`} stroke="#765947" strokeWidth="6"/></g>)}
          <rect x="260" y="790" width="380" height="102" rx="7" fill="#81283d" stroke="#eee3d0" strokeWidth="8"/><text x="450" y="850" textAnchor="middle" fill="#f2e7dc" fontSize="36" fontWeight="800" fontFamily="sans-serif">GIÁNG SINH AN LÀNH</text><text x="450" y="878" textAnchor="middle" fill="#e6d6c9" fontSize="15" fontWeight="700">PHỐ TUYẾT ĐÊM NOEL</text>
          <path d="M0 940H900V1200H0Z" fill="url(#road)"/><path d="M0 958H900M0 1080H900" stroke="#c6c6bd" strokeWidth="8" opacity=".55"/>
          <path d="M0 1030H900" stroke="#ede7dc" strokeWidth="2" opacity=".5"/><path d="M70 1200 250 940m120 260 40-260m160 260-15-260m175 260-105-260m205 260-190-260" stroke="#d4d0c8" strokeWidth="2" opacity=".4"/>
          {/* Christmas lights */}
          <path d="M120 603Q450 652 780 603" fill="none" stroke="#2d5a50" strokeWidth="9"/>
          {Array.from({ length: 19 }, (_, i) => <circle key={i} cx={130 + i * 35} cy={613 + Math.sin(i / 18 * Math.PI) * 31} r="5" fill={["#f9d667", "#d45c59", "#79c8df", "#f7f1cf"][i % 4]} />)}
          {/* Trees and street lamps */}
          {[85,815].map((x) => <g key={x}><path d={`M${x} 710v300`} stroke="#313d3b" strokeWidth="13"/><path d={`M${x-32} 760h64`} stroke="#313d3b" strokeWidth="12"/><circle cx={x} cy="750" r="22" fill="#e3dbbd" opacity=".22"/></g>)}
          {[240,660].map((x) => <g key={x}><path d={`M${x} 908  ${x-36} 975h72Z`} fill="#176454"/><path d={`M${x} 930 ${x-28} 982h56Z`} fill="#20745d"/><circle cx={x} cy="927" r="5" fill="#f3d16b"/><circle cx={x-18} cy="954" r="4" fill="#cf4c59"/><circle cx={x+19} cy="957" r="4" fill="#f3d16b"/><path d={`M${x} 975v24`} stroke="#5d4739" strokeWidth="8"/></g>)}
          {/* parked scooters, kept as simple silhouettes */}
          {[110,330,545,755].map((x) => <g key={x} opacity=".86"><circle cx={x} cy="1010" r="16" fill="#29383b"/><circle cx={x+67} cy="1010" r="16" fill="#29383b"/><path d={`M${x} 1008h30l16-30h27l14 30h-20`} fill="none" stroke="#d6c7a8" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/></g>)}
        </svg>

        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 28 }, (_, i) => <i key={i} className="ufo-snow absolute h-1.5 w-1.5 rounded-full bg-white/80" style={{ left: `${(i * 37 + 8) % 100}%`, top: `${(i * 43) % 90}%`, animationDuration: `${5 + (i % 6)}s`, animationDelay: `${-(i % 8)}s` }}/>) }
        </div>

        <div className="absolute left-1/2 top-[5%] z-20 -translate-x-1/2 rounded-2xl border border-white/80 bg-[#f9faef]/90 px-5 py-4 shadow-xl backdrop-blur-md sm:px-7">
          <div className="mb-3 whitespace-nowrap text-center text-sm font-bold text-[#60745d] sm:text-lg">✦ &nbsp;{phase === "idle" ? "Lớp mẫu đã sẵn sàng. Chờ UFO thôi!" : phase === "scanning" ? "UFO đang quét tìm mục tiêu…" : phase === "abducting" ? "UFO đang đưa bạn lên tàu!" : "Đã chọn xong!"}</div>
          <div className="flex items-center justify-center gap-5 sm:gap-9">
            <span className="rounded-xl bg-[#edf4e5] px-4 py-2 font-bold">{available.length} người</span>
            <Users className="h-7 w-7"/><button type="button" title="Âm thanh" onClick={() => setSound(!sound)} className="rounded-lg p-1 hover:bg-black/5">{sound ? <Volume2 className="h-7 w-7"/> : <VolumeX className="h-7 w-7"/>}</button>
          </div>
        </div>

        {phase !== "idle" && winner && <div className="absolute inset-x-0 top-[15%] z-10 mx-auto h-[65%] w-[30%] origin-top" style={{ background: "linear-gradient(180deg,rgba(255,251,190,.7),rgba(226,240,255,.16) 80%,transparent)", clipPath: "polygon(38% 0,62% 0,100% 100%,0 100%)", animation: "beam-pulse 1.1s ease-in-out infinite" }} />}
        <div className="absolute left-1/2 top-[12%] z-30 -translate-x-1/2" style={{ animation: "ufo-hover 2.2s ease-in-out infinite" }}>
          <svg width="150" height="75" viewBox="0 0 150 75" aria-label="UFO">
            <ellipse cx="75" cy="43" rx="70" ry="19" fill="#87999a" stroke="#e1e9d8" strokeWidth="4"/><ellipse cx="75" cy="35" rx="34" ry="25" fill="#b9dbe0" stroke="#e9f4e8" strokeWidth="4"/><ellipse cx="75" cy="34" rx="20" ry="16" fill="#526e70"/><circle cx="68" cy="32" r="3" fill="#f6e8ac"/><circle cx="81" cy="32" r="3" fill="#f6e8ac"/>{[20,45,75,105,130].map((x) => <circle key={x} cx={x} cy="49" r="3" fill="#f5dc82"/>)}
          </svg>
        </div>

        {candidates.map((student, index) => {
          const spot = SPOTS[index % SPOTS.length];
          const isWinner = winner?.id === student.id;
          const isAbsent = absentIds.includes(student.id);
          const name = student.fullName.split(" ").slice(-2).join(" ");
          const top = isWinner && phase === "abducting" ? 20 + (spot[1] - 20) * (1 - progress / 100) : spot[1];
          return <button key={student.id} type="button" onClick={() => phase === "idle" && setAbsentIds((ids) => isAbsent ? ids.filter((id) => id !== student.id) : [...ids, student.id])} title={isAbsent ? `${student.fullName} — vắng (nhấn để khôi phục)` : `${student.fullName} — nhấn để báo vắng`} className="ufo-student absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center border-0 bg-transparent p-0" style={{ left: `${spot[0]}%`, top: `${top}%`, transform: `translate(-50%,-50%) scale(${isWinner && phase === "abducting" ? 1 - progress / 130 : 1})`, opacity: isAbsent ? .38 : isWinner && phase === "captured" ? 0 : 1 }}>
            <span className={`mb-0.5 max-w-[92px] truncate rounded-full border border-[#d4dec8] bg-[#fbfff0] px-2 py-0.5 text-[9px] font-extrabold shadow-md sm:max-w-[120px] sm:px-2.5 sm:text-xs ${isWinner ? "text-rose-700 ring-2 ring-amber-300" : "text-[#48664e]"}`}>{name}</span>
            <svg width="31" height="54" viewBox="0 0 34 58" style={{ animation: `walk ${1.2 + (index % 4) * .2}s ease-in-out infinite` }} aria-hidden="true">
              <circle cx="17" cy="9" r="7" fill={index % 2 ? "#9b694c" : "#d6a17c"}/><path d="M10 8q1-8 8-7 7 1 7 8-5-5-15-1" fill={index % 3 ? "#443832" : "#282c35"}/><path d="M11 19q6-4 12 0l3 18H8Z" fill={SHIRTS[index % SHIRTS.length]}/><path d="m11 23-5 12m17-12 5 10" stroke="#bd8968" strokeWidth="3" strokeLinecap="round"/><path d="m12 37-3 15m13-15 4 15" stroke="#52565a" strokeWidth="4" strokeLinecap="round"/><path d="m8 53-2 2m20-2 2 2" stroke="#e9e4d6" strokeWidth="4" strokeLinecap="round"/><path d="M13 21h8" stroke="#6d8a76" strokeWidth="2"/>
            </svg>
          </button>;
        })}

        <div className="absolute bottom-3 right-3 z-30 sm:bottom-5 sm:right-5"><button type="button" className="flex items-center gap-2 rounded-full border-4 border-[#f1d36d] bg-[#286247] px-4 py-3 font-bold text-white shadow-xl sm:px-6 sm:py-4"><span className="text-lg">☏</span> Góp ý</button></div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#e7e8dd] bg-[#fffef8] px-3 py-4 sm:gap-5">
        <button type="button" onClick={phase === "idle" ? start : reset} disabled={phase === "idle" && available.length === 0} className="rounded-xl bg-[#4e9d7c] px-7 py-3 font-extrabold text-white shadow-[0_4px_0_#347252] disabled:opacity-50">🛸 &nbsp;{phase === "idle" ? "Bắt đầu" : "Vòng mới"}</button>
        <span className="font-bold text-[#70836a]">Số bạn được gọi</span><span className="rounded-xl border-2 border-[#d7dfcd] bg-white px-5 py-3 font-extrabold">1</span>
        <div className="flex w-full flex-wrap justify-center gap-2 sm:w-auto">
          <button type="button" onClick={reset} className="rounded-xl border border-[#e2e3d8] px-4 py-3 text-[#7b8877]"><RotateCcw className="inline h-5 w-5"/> Vòng mới</button>
          <button type="button" onClick={() => setSound(!sound)} className="rounded-xl border border-[#e2e3d8] px-4 py-3 text-[#7b8877]}>{sound ? <Volume2 className="h-5 w-5"/> : <VolumeX className="h-5 w-5"/>}</button>
          <button type="button" onClick={toggleFullscreen} className="rounded-xl border border-[#e2e3d8] px-4 py-3 text-[#7b8877]"><Maximize2 className="inline h-5 w-5"/> Toàn màn hình</button>
          <button type="button" onClick={() => setAbsentIds([])} className="rounded-xl border border-[#e2e3d8] px-4 py-3 text-[#7b8877]">Bỏ báo vắng</button>
          <button type="button" title="Nhấn vào học sinh để báo vắng" className="rounded-xl border border-[#e2e3d8] px-4 py-3 text-[#7b8877]"><HelpCircle className="h-5 w-5"/></button>
        </div>
      </div>
    </div>
  );
};

export default UfoAbductionGame;
