// Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447
import React from 'react';
import { Moon, Sun } from 'lucide-react';
import './DayNightToggle447.css';

interface DayNightToggle447Props {
  isDark: boolean;
  onToggle: () => void;
}

export const DayNightToggle447: React.FC<DayNightToggle447Props> = ({
  isDark,
  onToggle,
}) => {
  return (
    <button
      type="button"
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200/80 bg-white/80 text-stone-700 shadow-sm transition-all hover:border-[#C2410C]/35 hover:text-[#C2410C] active:scale-95 dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-300 dark:hover:border-amber-400/30 dark:hover:text-amber-300"
      role="switch"
      aria-checked={isDark}
      title={isDark ? 'Chuyển sang nền Sáng Kem' : 'Chuyển sang nền Tối Obsidian'}
      aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
      onClick={onToggle}
    >
      {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
};

export default DayNightToggle447;
