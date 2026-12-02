import { useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/supabase/config';
import { getCurrentUser, updateUserProfile, getProfileOverrides, isAccountAdmin } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { User } from '@/types';

/**
 * Custom Hook theo dõi trạng thái đăng nhập thời gian thực với Supabase Auth
 */
export function useAuth() {
  const { user, loading, setUser, clearUser, setLoading } = useAuthStore();

  useEffect(() => {
    let isMounted = true;

    const handleProfileUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<User>;
      if (customEvent.detail && isMounted) {
        setUser(customEvent.detail);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('11a10_profile_updated', handleProfileUpdated);
    }

    if (typeof window !== 'undefined' && sessionStorage.getItem('just_logged_out') === 'true') {
      clearUser();
      setLoading(false);
      return;
    }

    // Nếu chưa cấu hình Supabase (chế độ offline), mới dùng phiên lưu trong localStorage
    if (!isSupabaseConfigured) {
      const savedUserStr = localStorage.getItem('auth_user_11a10');
      if (savedUserStr) {
        try {
          setUser(JSON.parse(savedUserStr));
        } catch {
          clearUser();
        }
      } else {
        clearUser();
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    const safetyTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 1500);

    const syncSessionUser = async (sessionUser: { id: string; email?: string; user_metadata?: any } | null) => {
      if (!isMounted) return;
      if (!sessionUser) {
        localStorage.removeItem('auth_user_11a10');
        clearUser();
        return;
      }

      const profile = await getCurrentUser(sessionUser.id);
      const userIdentifier = sessionUser.email || sessionUser.id;
      const overrides = getProfileOverrides(userIdentifier);

      // Quyền admin chỉ được xác nhận từ bảng profiles trên Supabase hoặc danh sách email định danh chính xác
      const isUserAdmin = Boolean(
        profile?.role === 'admin' ||
        (sessionUser.email && isAccountAdmin(sessionUser.email))
      );
      const isHai =
        sessionUser.email?.toLowerCase() === 'haivannong2007@gmail.com' ||
        sessionUser.email?.toLowerCase() === 'haivanong2007@gmail.com';

      if (profile && isMounted) {
        const mergedUser: User = {
          ...profile,
          displayName: overrides.displayName || (isHai ? 'Nông Văn Hải (Admin)' : profile.displayName),
          photoURL: overrides.photoURL !== undefined ? overrides.photoURL : profile.photoURL,
          bannerCustomUrl: overrides.bannerCustomUrl !== undefined ? overrides.bannerCustomUrl : profile.bannerCustomUrl,
          bannerTheme: overrides.bannerTheme !== undefined ? overrides.bannerTheme : profile.bannerTheme,
          phoneNumber: overrides.phoneNumber !== undefined ? overrides.phoneNumber : profile.phoneNumber,
          bio: overrides.bio !== undefined ? overrides.bio : (isUserAdmin ? (profile.bio || 'Quản trị viên lớp 11A10 - THPT Cát Tiên') : profile.bio),
          role: isUserAdmin ? 'admin' : 'member',
          status: profile.status || 'active',
        };
        setUser(mergedUser);
      } else if (isMounted) {
        const fallbackUser: User = {
          uid: sessionUser.id,
          email: sessionUser.email || null,
          displayName:
            overrides.displayName ||
            sessionUser.user_metadata?.display_name ||
            (isHai ? 'Nông Văn Hải (Admin)' : isUserAdmin ? 'Ban Cán Sự 11A10 (Admin)' : (sessionUser.email?.split('@')[0] || 'Thành viên 11A10')),
          photoURL: overrides.photoURL !== undefined ? overrides.photoURL : (sessionUser.user_metadata?.avatar_url || null),
          bannerCustomUrl: overrides.bannerCustomUrl,
          bannerTheme: overrides.bannerTheme,
          role: isUserAdmin ? 'admin' : 'member',
          classId: '11A10',
          status: 'active',
        };
        setUser(fallbackUser);
      }
    };

    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!isMounted) return;
        if (sessionStorage.getItem('just_logged_out') === 'true') {
          clearUser();
          return;
        }
        await syncSessionUser(session?.user ?? null);
      })
      .catch((error) => {
        console.warn('Lỗi getSession Supabase:', error);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
        clearTimeout(safetyTimer);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;
        if (event === 'SIGNED_OUT' || sessionStorage.getItem('just_logged_out') === 'true') {
          clearUser();
          setLoading(false);
          return;
        }
        try {
          await syncSessionUser(session?.user ?? null);
        } catch (error) {
          console.error('Lỗi onAuthStateChange Supabase:', error);
        } finally {
          if (isMounted) setLoading(false);
        }
      }
    );

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('11a10_profile_updated', handleProfileUpdated);
      }
      subscription.unsubscribe();
    };
  }, [setUser, clearUser, setLoading]);

  const handleUpdateUser = useCallback(async (partial: Partial<User>) => {
    return await updateUserProfile(partial);
  }, []);

  const isAdmin = user?.role === 'admin';
  const isMember = user?.role === 'member' || isAdmin;
  const isActive = user?.status === 'active';

  return {
    user,
    loading,
    isAdmin,
    isMember,
    isActive,
    setUser,
    updateUser: handleUpdateUser,
    clearUser,
  };
}
