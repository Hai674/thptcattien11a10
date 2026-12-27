import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';

// Layouts
import { MainLayout } from '@/layouts/MainLayout';
import { AdminLayout } from '@/layouts/AdminLayout';

// Eager Home for fast first paint
import { Home } from '@/pages/Home';
import { useAuth } from '@/hooks/useAuth';
import { usePageSeo } from '@/hooks/usePageSeo';

// Lazy-loaded pages (code splitting)
const Login = lazy(() => import('@/pages/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('@/pages/Register').then((m) => ({ default: m.Register })));
const AnnouncementsPage = lazy(() => import('@/pages/Announcements').then((m) => ({ default: m.AnnouncementsPage })));
const AnnouncementDetailPage = lazy(() => import('@/pages/AnnouncementDetail').then((m) => ({ default: m.AnnouncementDetailPage })));
const MembersPage = lazy(() => import('@/pages/Members').then((m) => ({ default: m.MembersPage })));
const LibraryPage = lazy(() => import('@/pages/Library').then((m) => ({ default: m.LibraryPage })));
const TimetablePage = lazy(() => import('@/pages/Timetable').then((m) => ({ default: m.TimetablePage })));
const ProfilePage = lazy(() => import('@/pages/Profile').then((m) => ({ default: m.ProfilePage })));
const RandomGamePage = lazy(() => import('@/pages/RandomGamePage').then((m) => ({ default: m.RandomGamePage })));

const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsersPage })));
const AdminAnnouncementsPage = lazy(() => import('@/pages/admin/AdminAnnouncements').then((m) => ({ default: m.AdminAnnouncementsPage })));
const AdminMembersPage = lazy(() => import('@/pages/admin/AdminMembers').then((m) => ({ default: m.AdminMembersPage })));
const AdminLibraryPage = lazy(() => import('@/pages/admin/AdminLibrary').then((m) => ({ default: m.AdminLibraryPage })));
const AdminTimetablePage = lazy(() => import('@/pages/admin/AdminTimetable').then((m) => ({ default: m.AdminTimetablePage })));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettingsPage })));
const NotFound = lazy(() => import('@/components/ui/not-found-2').then((m) => ({ default: m.NotFound })));

const RouteFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center text-slate-400">
    <Loader2 className="w-6 h-6 animate-spin text-blue-400" aria-label="Đang tải trang" />
  </div>
);

const RouteSeo: React.FC = () => {
  usePageSeo();
  return null;
};

export const App: React.FC = () => {
  // Đồng bộ phiên đăng nhập toàn cục liên tục trong suốt vòng đời ứng dụng
  useAuth();

  return (
    <BrowserRouter>
      <RouteSeo />
      {/* Toast thông báo sonner */}
      <Toaster position="top-right" richColors />

      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Tuyến đường công khai (Public Routes) */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Tuyến đường chính cho mọi người: Khách có thể xem và quay số mà không cần đăng nhập */}
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="thong-bao" element={<AnnouncementsPage />} />
            <Route path="thong-bao/:id" element={<AnnouncementDetailPage />} />
            <Route path="thanh-vien" element={<MembersPage />} />
            <Route path="thu-vien" element={<LibraryPage />} />
            <Route path="thoi-khoa-bieu" element={<TimetablePage />} />
            <Route path="vong-quay" element={<RandomGamePage />} />
            <Route
              path="ca-nhan"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Tuyến đường dành riêng cho Ban Cán Sự & GVCN (Admin Routes) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireRole="admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="members" element={<AdminMembersPage />} />
            <Route path="library" element={<AdminLibraryPage />} />
            <Route path="timetable" element={<AdminTimetablePage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          {/* 404 Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
