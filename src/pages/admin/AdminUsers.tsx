import React, { useEffect, useState } from 'react';
import { User, Role, UserStatus } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { GlassButton } from '@/components/ui/glass-button';
import { Card } from '@/components/ui/card';
import {
  Users,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchUsersFromFirestore,
  saveUsersToStorage,
  updateUserRoleInFirestore,
  updateUserStatusInFirestore,
  deleteUserFromFirestore,
} from '@/services/userService';
import { getGivenName } from '@/utils/nameUtils';

export const AdminUsersPage: React.FC = () => {
  const { user } = useAuth();
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchUsersFromFirestore()
      .then((list) => {
        if (active) setUsersList(list);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Không tải được danh sách tài khoản từ máy chủ.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.uid]);

  const filteredUsers = usersList.filter((u) => {
    const matchSearch =
      (u.displayName && u.displayName.toLowerCase().includes(search.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleToggleRole = async (uid: string, currentRole: Role, name: string | null) => {
    const newRole: Role = currentRole === 'admin' ? 'member' : 'admin';
    try {
      await updateUserRoleInFirestore(uid, newRole);
      const next = usersList.map((u) => (u.uid === uid ? { ...u, role: newRole } : u));
      setUsersList(next);
      saveUsersToStorage(next);
      toast.success(`Đã đổi vai trò của ${name || uid} thành: ${newRole.toUpperCase()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đổi vai trò.');
    }
  };

  const handleToggleBlock = async (uid: string, currentStatus: UserStatus, name: string | null) => {
    const newStatus: UserStatus = currentStatus === 'blocked' ? 'active' : 'blocked';
    try {
      await updateUserStatusInFirestore(uid, newStatus);
      const next = usersList.map((u) => (u.uid === uid ? { ...u, status: newStatus } : u));
      setUsersList(next);
      saveUsersToStorage(next);
      toast.info(newStatus === 'blocked' ? `Đã khóa tài khoản ${name}` : `Đã mở khóa tài khoản ${name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.');
    }
  };

  const handleDelete = async (uid: string, name: string | null) => {
    if (!confirm(`Bạn có chắc muốn xóa tài khoản "${name || uid}" khỏi hệ thống?`)) return;
    try {
      await deleteUserFromFirestore(uid);
      const next = usersList.filter((u) => u.uid !== uid);
      setUsersList(next);
      saveUsersToStorage(next);
      toast.success(`Đã xóa tài khoản ${name || uid}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa tài khoản.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl">
        <div className="flex items-start gap-3">
          <Users className="w-6 h-6 text-amber-400 mt-1 shrink-0" />
          <div>
            <h1 className="text-2xl font-extrabold text-white">Quản Lý Tài Khoản Thành Viên</h1>
            <p className="text-xs text-stone-300 mt-1">
              Danh sách tài khoản đồng bộ trực tiếp từ Firebase
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <Input
            type="text"
            placeholder="Tìm theo tên hoặc email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs border-white/20 bg-white/[0.08] text-white placeholder:text-stone-400 focus:border-white/40"
          />
        </div>
      </Card>

      {loadError && (
        <div role="alert" className="px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300">
          {loadError}
        </div>
      )}

      <div className="px-4 py-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 text-xs text-amber-200">
        Lưu ý: Quyền ghi Firestore hiện chỉ mở cho 2 email quản trị gốc đã xác minh trong firestore.rules (nongvanhai2007210@gmail.com, hainong2010@gmail.com). Tài khoản khác dù đổi thành ADMIN ở đây vẫn sẽ bị chặn ghi cho tới khi cập nhật rule.
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.04] border border-white/10 w-fit">
        {[
          { id: 'all', label: `Tất cả (${usersList.length})`, color: 'text-white' },
          { id: 'active', label: `Đang hoạt động (${usersList.filter((u) => u.status !== 'blocked').length})`, color: 'text-emerald-300' },
          { id: 'blocked', label: `Bị khóa (${usersList.filter((u) => u.status === 'blocked').length})`, color: 'text-red-300' },
        ].map((tab) =>
          statusFilter === tab.id ? (
            <GlassButton
              key={tab.id}
              size="sm"
              onClick={() => setStatusFilter(tab.id)}
              contentClassName={`px-3.5 py-1.5 text-xs font-semibold ${tab.color}`}
            >
              <span>{tab.label}</span>
            </GlassButton>
          ) : (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-stone-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              {tab.label}
            </button>
          )
        )}
      </div>

      <Card className="overflow-hidden p-0 rounded-2xl">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs min-w-[580px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.06] text-stone-300 uppercase font-semibold">
                <th className="p-4">Học sinh</th>
                <th className="p-4">Lớp</th>
                <th className="p-4">Vai trò (Role)</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-stone-400">
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-stone-400">
                    Chưa có tài khoản phù hợp trên hệ thống.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-white/[0.04] transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-bold text-stone-200 text-xs px-1 select-none shrink-0">
                          <span className="truncate max-w-full">{getGivenName(u.displayName) || 'U'}</span>
                        </div>
                        <div>
                          <p className="font-bold text-white">{u.displayName}</p>
                          <p className="text-[11px] text-stone-400">{u.email || '(Ẩn email)'}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 font-semibold text-primary">{u.classId}</td>

                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          u.role === 'admin' ? 'text-amber-300' : 'text-stone-300'
                        }`}
                      >
                        {u.role === 'admin' ? (
                          <>
                            <ShieldAlert className="w-3 h-3 text-amber-400" /> ADMIN
                          </>
                        ) : (
                          'MEMBER'
                        )}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`font-semibold ${
                          u.status === 'blocked' ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {u.status === 'blocked' ? 'Bị khóa' : 'Đang hoạt động'}
                      </span>
                    </td>

                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      <GlassButton
                        size="sm"
                        variant="primary"
                        onClick={() => handleToggleRole(u.uid, u.role, u.displayName)}
                      >
                        <Shield className="w-3 h-3 text-white" />
                        <span>{u.role === 'admin' ? 'Hạ xuống Member' : 'Cấp quyền Admin'}</span>
                      </GlassButton>

                      <GlassButton
                        size="sm"
                        variant="secondary"
                        onClick={() => handleToggleBlock(u.uid, u.status, u.displayName)}
                      >
                        <span>{u.status === 'blocked' ? 'Mở khóa' : 'Khóa'}</span>
                      </GlassButton>

                      <GlassButton
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(u.uid, u.displayName)}
                        title="Xóa tài khoản"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </GlassButton>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminUsersPage;
