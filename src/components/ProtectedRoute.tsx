import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Role } from '@/types';
import { Loader2, ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireRole?: Role;
  allowPending?: boolean;
}

/**
 * Component bảo vệ các tuyến đường (routes) yêu cầu đăng nhập hoặc phân quyền
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireRole,
}) => {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading && !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#060913] text-foreground">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground font-medium">Đang kiểm tra quyền truy cập...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.status === 'blocked') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#060913] text-slate-100">
        <div className="max-w-md w-full glass-panel p-6 rounded-3xl shadow-2xl border border-white/15 text-center">
          <div className="w-14 h-14 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Tài khoản tạm thời bị khóa</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Tài khoản <span className="font-semibold text-foreground">{user.displayName || user.email}</span> đã bị tạm khóa. Vui lòng liên hệ Ban cán sự lớp 11A10 để được hỗ trợ
          </p>
        </div>
      </div>
    );
  }

  // Chỉ cho phép truy cập admin khi user đã xác thực có role admin từ store/server
  if (requireRole === 'admin' && !isAdmin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
