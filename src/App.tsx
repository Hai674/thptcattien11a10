import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from '@/components/ProtectedRoute';

// Layouts
import { MainLayout } from '@/layouts/MainLayout';
import { AdminLayout } from '@/layouts/AdminLayout';

// Public Pages
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';

// Member Pages
import { Home } from '@/pages/Home';
import { AnnouncementsPage } from '@/pages/Announcements';
import { AnnouncementDetailPage } from '@/pages/AnnouncementDetail';
import { MembersPage } from '@/pages/Members';
import { LibraryPage } from '@/pages/Library';
import { TimetablePage } from '@/pages/Timetable';
import { ProfilePage } from '@/pages/Profile';
import { RandomGamePage } from '@/pages/RandomGamePage';

// Admin Pages
import { AdminDashboard } from '@/pages/admin/Dashboard';
import { AdminUsersPage } from '@/pages/admin/AdminUsers';
import { AdminAnnouncementsPage } from '@/pages/admin/AdminAnnouncements';
import { AdminMembersPage } from '@/pages/admin/AdminMembers';
import { AdminLibraryPage } from '@/pages/admin/AdminLibrary';
import { AdminTimetablePage } from '@/pages/admin/AdminTimetable';
import { AdminSettingsPage } from '@/pages/admin/AdminSettings';
import { NotFound } from '@/components/ui/not-found-2';
import { useAuth } from '@/hooks/useAuth';

export const App: React.FC = () => {
  // Đồng bộ phiên đăng nhập toàn cục liên tục trong suốt vòng đời ứng dụng
  useAuth();

  return (
    <BrowserRouter>
      {/* Toast thông báo sonner */}
      <Toaster position="top-right" richColors />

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
    </BrowserRouter>
  );
};

export default App;
