import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { INITIAL_TIMETABLE } from '@/data/mockData';
import {
  fetchAnnouncementsFromSupabase,
  loadAnnouncementsFromStorage,
} from '@/services/announcementService';
import { loadMembersFromStorage } from '@/services/memberService';
import {
  fetchTimetableFromSupabase,
  loadTimetableFromStorage,
} from '@/services/timetableExcelService';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'Hôm nay học môn gì?',
  'Có thông báo nào mới?',
  'Ban cán sự lớp gồm ai?',
];

const DAY_LABELS: Record<string, string> = {
  '2': 'Thứ Hai',
  '3': 'Thứ Ba',
  '4': 'Thứ Tư',
  '5': 'Thứ Năm',
  '6': 'Thứ Sáu',
  '7': 'Thứ Bảy',
  CN: 'Chủ Nhật',
};

const PERIOD_LABELS: Array<{ key: string; label: string }> = [
  { key: '1', label: 'Sáng T1 (07:00-07:45)' },
  { key: '2', label: 'Sáng T2 (07:50-08:35)' },
  { key: '3', label: 'Sáng T3 (08:50-09:35)' },
  { key: '4', label: 'Sáng T4 (09:40-10:25)' },
  { key: '5', label: 'Sáng T5' },
  { key: 'c1', label: 'Chiều T1 (14:00-14:45)' },
  { key: 'c2', label: 'Chiều T2 (14:50-15:35)' },
  { key: 'c3', label: 'Chiều T3 (15:50-16:35)' },
  { key: 'c4', label: 'Chiều T4 (16:40-17:25)' },
];

function buildClassContext(): string {
  const now = new Date();
  const vnTime = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(now);

  const lines: string[] = [`Thời điểm hiện tại: ${vnTime}`];

  const timetable = loadTimetableFromStorage() || INITIAL_TIMETABLE;
  const scheduleLines: string[] = [];
  for (const [dayKey, dayLabel] of Object.entries(DAY_LABELS)) {
    const daySlots = timetable.schedule?.[dayKey];
    if (!daySlots) continue;
    const filled = PERIOD_LABELS.map((p) => {
      const slot = daySlots[p.key];
      if (!slot?.subject?.trim()) return '';
      const extra = [slot.teacher, slot.room].filter(Boolean).join(', ');
      return `${p.label}: ${slot.subject}${extra ? ` (${extra})` : ''}`;
    }).filter(Boolean);
    if (filled.length > 0) {
      scheduleLines.push(`- ${dayLabel}: ${filled.join('; ')}`);
    }
  }
  if (scheduleLines.length > 0) {
    lines.push('Thời khóa biểu lớp 11A10:', ...scheduleLines);
  }

  const announcements = loadAnnouncementsFromStorage().slice(0, 8);
  if (announcements.length > 0) {
    lines.push('Thông báo gần đây:');
    for (const item of announcements) {
      const dateStr = new Date(item.createdAt).toLocaleDateString('vi-VN');
      const excerpt = String(item.content || '').replace(/\s+/g, ' ').trim().slice(0, 220);
      lines.push(
        `- [${item.priority === 'urgent' ? 'Khẩn' : 'Thường'} | ${dateStr}] ${item.title}: ${excerpt}`
      );
    }
  }

  // Only include public officer names and roles; never send private fields like phone/email/birthDate.
  const members = loadMembersFromStorage();
  const bcs = members.filter(
    (m) =>
      m.role.includes('Lớp trưởng') ||
      m.role.includes('Bí thư') ||
      m.role.includes('Lớp phó')
  );
  lines.push(`Sĩ số lớp: ${members.length} học sinh.`);
  if (bcs.length > 0) {
    lines.push(`Ban cán sự: ${bcs.map((m) => `${m.fullName} (${m.role})`).join(', ')}.`);
  }

  return lines.join('\n').slice(0, 5800);
}

export const ClassChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSyncedRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const ensureFreshContext = async () => {
    if (Date.now() - lastSyncedRef.current < 30_000) return;
    lastSyncedRef.current = Date.now();
    await Promise.allSettled([
      fetchTimetableFromSupabase(),
      fetchAnnouncementsFromSupabase(),
    ]);
  };

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    void ensureFreshContext();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, error]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages: Message[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      await ensureFreshContext();
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.slice(-16),
          context: buildClassContext(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      if (!response.ok || !data.reply) {
        setError(data.error || 'Chưa nhận được phản hồi. Vui lòng thử lại.');
        return;
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
    } catch {
      setError('Không kết nối được tới máy chủ hỏi đáp.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="fixed right-4 bottom-24 md:right-6 md:bottom-6 z-40">
      {open ? (
        <section
          aria-label="Khung hỏi đáp lớp 11A10"
          className="w-[min(360px,calc(100vw-24px))] h-[min(470px,calc(100vh-140px))] rounded-2xl border border-[#E7E0D6] dark:border-white/15 bg-white dark:bg-[#1A1614] text-stone-900 dark:text-stone-100 flex flex-col overflow-hidden"
        >
          <header className="px-4 py-3 border-b border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.03] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="w-4 h-4 text-[#C2410C] dark:text-amber-400 shrink-0" />
              <h2 className="text-sm font-bold truncate">Hỏi đáp 11A10</h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  title="Cuộc trò chuyện mới"
                  aria-label="Xóa lịch sử trò chuyện"
                  className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng khung hỏi đáp"
                className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs leading-relaxed">
            {messages.length === 0 ? (
              <div className="space-y-3 py-2">
                <p className="text-stone-600 dark:text-stone-300">
                  Hỏi nhanh về thời khóa biểu, thông báo lớp, ban cán sự hoặc bài học.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2D6C5] dark:border-white/15 bg-[#FAF5EE] dark:bg-white/[0.04] hover:border-[#C2410C]/50 text-stone-700 dark:text-stone-200 text-left transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={
                    msg.role === 'user'
                      ? 'ml-8 px-3 py-2 rounded-xl bg-[#C2410C] text-white whitespace-pre-wrap break-words'
                      : 'mr-6 px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.07] text-stone-900 dark:text-stone-100 whitespace-pre-wrap break-words'
                  }
                >
                  {msg.content}
                </div>
              ))
            )}

            {loading && (
              <div className="mr-6 px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.07] text-stone-500 dark:text-stone-400">
                Đang trả lời...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="px-3 py-2 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-2.5 border-t border-stone-200 dark:border-white/10 flex items-end gap-2 bg-stone-50 dark:bg-white/[0.02]"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhập câu hỏi..."
              disabled={loading}
              className="flex-1 resize-none max-h-24 rounded-xl border border-stone-200 dark:border-white/15 bg-white dark:bg-[#141210] px-3 py-2 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#C2410C]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi câu hỏi"
              className="h-8 w-8 shrink-0 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở khung hỏi đáp"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-full border border-[#E7E0D6] dark:border-white/15 bg-white dark:bg-[#1A1614] hover:border-[#C2410C]/50 text-stone-900 dark:text-stone-100 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#C2410C] dark:text-amber-400" />
          <span className="hidden sm:inline">Hỏi đáp</span>
        </button>
      )}
    </div>
  );
};

export default ClassChatWidget;
