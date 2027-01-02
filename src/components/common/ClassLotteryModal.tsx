import React, { useState, useEffect, useMemo } from 'react';
import { loadMembersFromStorage } from '@/services/memberService';
import { Member } from '@/types';
import { DEFAULT_11A10_STUDENTS, StudentCandidate } from '@/data/classDefaultStudents';
import { LuckyWheelCanvas } from '@/components/games/LuckyWheelCanvas';
import { CyberSlotRoller } from '@/components/games/CyberSlotRoller';
import { MysteryCardDeck } from '@/components/games/MysteryCardDeck';
import { DuckRaceGame } from '@/components/games/DuckRaceGame';
import { UfoAbductionGame } from '@/components/games/UfoAbductionGame';
import { GlassButton } from '@/components/ui/glass-button';
import { Link } from 'react-router-dom';
import {
  Dices,
  Trophy,
  X,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Users,
  CheckCircle2,
  Award,
  Zap,
  Layers,
} from 'lucide-react';
import { cyberAudio } from '@/utils/cyberAudio';
import { toast } from 'sonner';

interface ClassLotteryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GameMode = 'card' | 'wheel' | 'slot' | 'duck' | 'ufo';

export const ClassLotteryModal: React.FC<ClassLotteryModalProps> = ({ isOpen, onClose }) => {
  const [allStudents, setAllStudents] = useState<StudentCandidate[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>('card');
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<StudentCandidate | null>(null);
  const [calledIds, setCalledIds] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('11a10_called_students');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [excludeCalled, setExcludeCalled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    if (isOpen) {
      const fromStorage = loadMembersFromStorage();
      if (fromStorage.length > 0) {
        const mapped: StudentCandidate[] = fromStorage.map((m: Member, idx: number) => ({
          id: m.id || String(idx + 1),
          fullName: m.fullName,
          role: m.role || 'Học sinh',
        }));
        setAllStudents(mapped);
      } else {
        setAllStudents(DEFAULT_11A10_STUDENTS);
      }
      setWinner(null);
      setIsSpinning(false);
    }
  }, [isOpen]);

  // Lưu session gọi tên
  useEffect(() => {
    sessionStorage.setItem('11a10_called_students', JSON.stringify(calledIds));
  }, [calledIds]);

  const activeCandidates = useMemo(() => {
    return allStudents.filter((student) => {
      if (excludeCalled && calledIds.includes(student.id)) {
        return false;
      }
      return true;
    });
  }, [allStudents, excludeCalled, calledIds]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    cyberAudio.enabled = next;
  };

  const handleSpinStart = () => {
    if (activeCandidates.length === 0) {
      toast.error('Không còn học sinh khả dụng!');
      return;
    }
    setWinner(null);
    setIsSpinning(true);
  };

  const handleSpinEnd = (chosenWinner: StudentCandidate) => {
    setIsSpinning(false);
    setWinner(chosenWinner);
    cyberAudio.playFanfare();
  };

  const handleMarkCalled = (studentId: string) => {
    if (!calledIds.includes(studentId)) {
      setCalledIds((prev) => [...prev, studentId]);
      toast.success('Đã ghi nhận bạn được gọi!');
    }
    setWinner(null);
  };

  const handleResetCalled = () => {
    setCalledIds([]);
    setWinner(null);
    toast.success('Đã đặt lại lượt gọi cho tiết học!');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 overflow-y-auto">
      <div className="relative w-full max-w-3xl max-h-[96vh] sm:max-h-[92vh] overflow-y-auto rounded-2xl bg-[#1A1614] border border-white/10 p-3.5 sm:p-6 text-center space-y-3 sm:space-y-4 my-auto">
        <button
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-stone-300 flex items-center justify-center transition-colors z-20"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 sm:space-y-1.5 pt-1">
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 text-stone-400 text-[10px] sm:text-xs font-sans">
              <span>Bốc thăm &amp; gọi tên 11A10</span>
            </span>
            <Link
              to="/vong-quay"
              onClick={onClose}
              className="text-[10px] sm:text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Mở toàn màn hình</span>
            </Link>
          </div>
          <h2 className="font-display text-base sm:text-2xl font-bold text-white">
            Chọn ngẫu nhiên học sinh lên bảng
          </h2>
          <p className="text-[10px] sm:text-xs text-stone-400 max-w-md mx-auto">
            Thẻ bài, Vòng quay, Xèng số, Đua vịt và UFO
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 pt-0.5 sm:pt-1">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-[#120F0D] p-1 rounded-xl border border-white/10 max-w-full overflow-x-auto scrollbar-thin">
            {[
              { id: 'card', label: 'Thẻ bài', title: 'Lật thẻ bài' },
              { id: 'wheel', label: 'Vòng quay', title: 'Vòng quay' },
              { id: 'slot', label: 'Xèng số', title: 'Quay số xèng' },
              { id: 'duck', label: 'Đua vịt', title: 'Đua vịt' },
              { id: 'ufo', label: 'UFO', title: 'UFO gọi tên' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setGameMode(tab.id as any);
                  cyberAudio.playClick();
                }}
                className={`px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                  gameMode === tab.id
                    ? 'text-white font-semibold bg-[#C2410C]'
                    : 'text-stone-400 hover:text-white'
                }`}
                title={tab.title}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 px-3 py-2 rounded-xl bg-[#120F0D] border border-white/10 text-[10px] sm:text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2 text-stone-300">
            <Users className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Sĩ số: <strong className="text-white">{allStudents.length} học sinh</strong> • Còn lại: <strong className="text-amber-400">{activeCandidates.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 cursor-pointer text-stone-300 select-none">
              <input
                type="checkbox"
                checked={excludeCalled}
                onChange={(e) => setExcludeCalled(e.target.checked)}
                className="rounded border-stone-700 bg-stone-900 accent-[#C2410C]"
              />
              <span>Tránh gọi trùng ({calledIds.length})</span>
            </label>

            {calledIds.length > 0 && (
              <button
                type="button"
                onClick={handleResetCalled}
                className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-0.5 font-sans"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Đặt lại
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSound}
              className="text-stone-400 hover:text-white p-1"
              title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-red-400" />}
            </button>
          </div>
        </div>

        <div className="relative py-6 px-4 rounded-2xl bg-[#120F0D] border border-white/10 flex flex-col items-center justify-center min-h-[360px] overflow-hidden">
          {activeCandidates.length === 0 ? (
            <div className="text-center py-8 space-y-3 relative z-10">
              <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
              <h4 className="text-base font-bold text-white">Đã gọi hết học sinh trong danh sách!</h4>
              <p className="text-xs text-stone-400">Bấm đặt lại để bắt đầu vòng gọi mới.</p>
              <GlassButton size="sm" variant="primary" onClick={handleResetCalled}>
                <span>Đặt lại lượt gọi</span>
              </GlassButton>
            </div>
          ) : (
            <div className="relative z-10 w-full flex items-center justify-center">
              {gameMode === 'wheel' && (
                <LuckyWheelCanvas
                  candidates={activeCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleSpinStart}
                  onSpinEnd={handleSpinEnd}
                  selectedPurpose="Bốc thăm ngẫu nhiên"
                />
              )}

              {gameMode === 'slot' && (
                <CyberSlotRoller
                  candidates={activeCandidates}
                  isSpinning={isSpinning}
                  onSpinStart={handleSpinStart}
                  onSpinEnd={handleSpinEnd}
                />
              )}

              {gameMode === 'card' && (
                <MysteryCardDeck
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                />
              )}

              {gameMode === 'duck' && (
                <DuckRaceGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                />
              )}

              {gameMode === 'ufo' && (
                <UfoAbductionGame
                  candidates={activeCandidates}
                  onSelectWinner={handleSpinEnd}
                />
              )}
            </div>
          )}

          {winner && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/80">
              <div className="w-full max-w-[90vw] sm:max-w-xs rounded-2xl bg-[#1A1614] border border-amber-400/30 p-5 sm:p-6 text-center space-y-4 relative">
                <button
                  type="button"
                  onClick={() => setWinner(null)}
                  aria-label="Đóng"
                  className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 text-stone-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                <div className="mx-auto w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
                  <Trophy className="w-6 h-6" />
                </div>

                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-bold font-sans tracking-wider uppercase">
                    <Award className="w-3.5 h-3.5" />
                    <span>Kết quả gọi tên</span>
                  </div>

                  <h3 className="text-lg sm:text-2xl font-bold tracking-tight font-display text-white pt-0.5">
                    {winner.fullName}
                  </h3>

                  <div className="flex items-center justify-center gap-2 pt-0.5 text-xs font-sans">
                    <span className="text-amber-300 font-semibold">
                      {winner.role || 'Thành viên'}
                    </span>
                    <span className="text-stone-500">•</span>
                    <span className="text-stone-400">
                      11A10 • Cát Tiên
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <GlassButton
                    size="sm"
                    variant="primary"
                    onClick={() => handleMarkCalled(winner.id)}
                    className="w-full"
                    contentClassName="flex items-center justify-center gap-2 text-xs font-semibold text-white py-0.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đánh dấu đã gọi</span>
                  </GlassButton>

                  <GlassButton
                    size="sm"
                    variant="secondary"
                    onClick={() => setWinner(null)}
                    className="w-full"
                    contentClassName="flex items-center justify-center gap-2 text-xs font-semibold text-stone-200 py-0.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Quay bạn tiếp theo</span>
                  </GlassButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClassLotteryModal;
