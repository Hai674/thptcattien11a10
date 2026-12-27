import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Announcement } from '@/types';
import { loadAnnouncementsFromStorage, fetchAnnouncementsFromSupabase } from '@/services/announcementService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GlassButton } from '@/components/ui/glass-button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Bell,
  Search,
  Flame,
  Calendar,
  User,
  ArrowRight,
  Eye,
} from 'lucide-react';

export const AnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    loadAnnouncementsFromStorage()
  );
  const [filter, setFilter] = useState<'all' | 'urgent' | 'normal'>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchAnnouncementsFromSupabase().then(setAnnouncements);
  }, []);

  const filteredList = announcements.filter((item) => {
    const matchFilter = filter === 'all' || item.priority === filter;
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.content.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-600/10 dark:bg-amber-500/10 text-red-700 dark:text-amber-300 rounded-2xl border border-red-600/20 dark:border-amber-500/20">
            <Bell className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-extrabold text-stone-900 dark:text-white">Bảng Tin & Thông Báo Lớp</h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Thông tin nề nếp, thi cử, hoạt động phong trào Đoàn trường
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none z-10" />
            <Input
              type="text"
              placeholder="Tìm thông báo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 text-xs rounded-xl"
            />
          </div>
        </div>
      </Card>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <GlassButton
          size="sm"
          variant={filter === 'all' ? 'primary' : 'secondary'}
          onClick={() => setFilter('all')}
        >
          <span>Tất cả ({announcements.length})</span>
        </GlassButton>
        <GlassButton
          size="sm"
          variant={filter === 'urgent' ? 'destructive' : 'secondary'}
          onClick={() => setFilter('urgent')}
        >
          <Flame className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
          <span>Khẩn cấp</span>
        </GlassButton>
        <GlassButton
          size="sm"
          variant={filter === 'normal' ? 'primary' : 'secondary'}
          onClick={() => setFilter('normal')}
        >
          <span>Thông báo thường</span>
        </GlassButton>
      </div>

      {/* Danh sách thông báo */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <Card className="p-12 text-center text-stone-500 dark:text-stone-400">
            Không tìm thấy thông báo nào phù hợp với từ khóa "{search}"
          </Card>
        ) : (
          filteredList.map((item) => (
            <article key={item.id}>
              <Card className="hover:scale-[1.008] transition-all duration-300">
                <CardContent className="p-5 md:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.priority === 'urgent' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-300">
                          <Flame className="w-3.5 h-3.5 text-red-500 dark:text-red-400" /> THÔNG BÁO KHẨN
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300 border border-amber-500/20">
                          Tin lớp
                        </span>
                      )}
                      <span className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-stone-400 dark:text-stone-500" />
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <span className="text-xs text-stone-500 flex items-center gap-1 font-mono">
                      <Eye className="w-3.5 h-3.5" /> {item.views} lượt xem
                    </span>
                  </div>

                  <Link to={`/thong-bao/${item.id}`} className="block group">
                    <h2 className="text-lg font-display font-bold text-stone-900 dark:text-white group-hover:text-red-700 dark:group-hover:text-amber-300 transition-colors">
                      {item.title}
                    </h2>
                  </Link>

                  <p className="text-stone-600 dark:text-stone-300 text-xs md:text-sm line-clamp-3 whitespace-pre-line leading-relaxed">
                    {item.content}
                  </p>

                  <div className="pt-3 border-t border-stone-200 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-red-600 dark:text-amber-400" />
                      <span>Người gửi: <strong className="text-stone-800 dark:text-stone-200">{item.authorName}</strong></span>
                    </span>
                    <Link to={`/thong-bao/${item.id}`}>
                      <GlassButton
                        size="sm"
                        variant="primary"
                      >
                        <span>Đọc toàn bộ</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </GlassButton>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export default AnnouncementsPage;
