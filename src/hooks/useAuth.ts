import { useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/firebase/config';
import { getCurrentUser, updateUserProfile, getProfileOverrides, isAccountAdmin } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { User } from '@/types';

/**
 * Custom Hook theo dõi trạng thái đăng nhập thời gian thực với Firebase Auth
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

    if (!isFirebaseConfigured) {
      clearUser();
      setLoading(false);
      return;
    }

    setLoading(true);
    const safetyTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 2000);

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!isMounted) return;
      if (!fbUser || sessionStorage.getItem('just_logged_out') === 'true') {
        localStorage.removeItem('auth_user_11a10');
        clearUser();
        setLoading(false);
        clearTimeout(safetyTimer);
        return;
      }

      try {
        const profile = await getCurrentUser(fbUser.uid);
        const overrides = getProfileOverrides(fbUser.email || fbUser.uid);
        const isUserAdmin = Boolean(
          profile?.role === 'admin' || isAccountAdmin(fbUser.email)
        );

        if (profile && isMounted) {
          setUser({
            ...profile,
            displayName: overrides.displayName || profile.displayName,
            photoURL: overrides.photoURL !== undefined ? overrides.photoURL : profile.photoURL,
            bannerCustomUrl: overrides.bannerCustomUrl ?? profile.bannerCustomUrl,
            bannerTheme: overrides.bannerTheme ?? profile.bannerTheme,
            phoneNumber: overrides.phoneNumber ?? profile.phoneNumber,
            bio: overrides.bio ?? profile.bio,
            role: isUserAdmin ? 'admin' : 'member',
            status: profile.status || 'active',
          });
        } else if (isMounted) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || null,
            displayName:
              overrides.displayName ||
              fbUser.displayName ||
              fbUser.email?.split('@')[0] ||
              'Thành viên 11A10',
            photoURL: overrides.photoURL !== undefined ? overrides.photoURL : fbUser.photoURL,
            role: isUserAdmin ? 'admin' : 'member',
            classId: '11A10',
            status: 'active',
          });
        }
      } catch (err) {
        console.warn('Lỗi đồng bộ Firebase Auth:', err);
      } finally {
        if (isMounted) setLoading(false);
        clearTimeout(safetyTimer);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('11a10_profile_updated', handleProfileUpdated);
      }
      unsubscribe();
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
