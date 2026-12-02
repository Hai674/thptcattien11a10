import { supabase, isSupabaseConfigured } from '@/supabase/config';
import { User } from '@/types';
import { useAuthStore } from '@/store/authStore';

export const OVERRIDES_STORAGE_KEY = '11a10_user_profile_overrides';
export const ACTIVE_PROFILE_KEY = '11a10_active_profile';

export const ADMIN_EMAILS: string[] = [
  'admin@11a10.edu.vn',
  'haivannong2007@gmail.com',
  'haivanong2007@gmail.com',
];

export function isAccountAdmin(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return ADMIN_EMAILS.includes(clean);
}

/**
 * Lưu vào LocalStorage an toàn với cơ chế tự động dọn dẹp cache nếu chạm hạn mức Quota 5MB
 */
export function safeSetItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err: any) {
    console.warn(`Cảnh báo QuotaExceededError khi lưu ${key}:`, err);
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('sb-') || k.includes('cache') || k.startsWith('11a10_temp'))) {
          localStorage.removeItem(k);
        }
      }
      localStorage.setItem(key, value);
      return true;
    } catch (e2) {
      console.error('Không thể lưu localStorage sau khi dọn dẹp:', e2);
      return false;
    }
  }
}

/**
 * Lấy các thông tin tùy biến (Tên, Avatar, Ảnh bìa, Bio, SĐT) đã được người dùng lưu cục bộ
 */
export function getProfileOverrides(identifier?: string | null): Partial<User> {
  if (typeof window === 'undefined') return {};
  try {
    let result: Partial<User> = {};

    const activeRaw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (activeRaw) {
      try {
        const parsedActive = JSON.parse(activeRaw);
        if (parsedActive && typeof parsedActive === 'object') {
          result = { ...parsedActive };
        }
      } catch {}
    }

    const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
    if (raw) {
      try {
        const map = JSON.parse(raw);
        if (identifier) {
          const cleanId = identifier.toLowerCase();
          if (map[cleanId]) {
            result = { ...result, ...map[cleanId] };
          }
        }
      } catch {}
    }

    const authUserRaw = localStorage.getItem('auth_user_11a10');
    if (authUserRaw) {
      try {
        const authUser = JSON.parse(authUserRaw);
        if (!result.displayName && authUser.displayName) result.displayName = authUser.displayName;
        if (result.photoURL === undefined && authUser.photoURL !== undefined) result.photoURL = authUser.photoURL;
        if (result.bannerCustomUrl === undefined && authUser.bannerCustomUrl !== undefined) result.bannerCustomUrl = authUser.bannerCustomUrl;
        if (result.phoneNumber === undefined && authUser.phoneNumber !== undefined) result.phoneNumber = authUser.phoneNumber;
        if (result.bio === undefined && authUser.bio !== undefined) result.bio = authUser.bio;
      } catch {}
    }

    return result;
  } catch {
    return {};
  }
}

/**
 * Lưu các thông tin tùy biến vào bộ nhớ cục bộ
 */
export function saveProfileOverrides(identifier: string, partial: Partial<User>): void {
  if (typeof window === 'undefined') return;
  try {
    let currentActive: Partial<User> = {};
    const activeRaw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (activeRaw) {
      try { currentActive = JSON.parse(activeRaw); } catch {}
    }
    const newActive = {
      ...currentActive,
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    safeSetItem(ACTIVE_PROFILE_KEY, JSON.stringify(newActive));

    if (identifier) {
      const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
      let map: Record<string, any> = {};
      if (raw) {
        try { map = JSON.parse(raw); } catch {}
      }
      const cleanId = identifier.toLowerCase();
      map[cleanId] = {
        ...(map[cleanId] || {}),
        ...partial,
        updatedAt: new Date().toISOString(),
      };
      safeSetItem(OVERRIDES_STORAGE_KEY, JSON.stringify(map));
    }
  } catch (err) {
    console.warn('Lỗi khi lưu profile overrides:', err);
  }
}

/**
 * Lấy thông tin chi tiết của người dùng từ Supabase bảng `profiles`
 */
export async function getCurrentUser(uid?: string): Promise<User | null> {
  if (!isSupabaseConfigured) return null;

  try {
    let targetUid = uid;
    if (!targetUid) {
      const { data: authData } = await supabase.auth.getUser();
      targetUid = authData.user?.id;
    }
    if (!targetUid) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', targetUid)
      .maybeSingle();

    if (error) {
      console.warn('Lỗi khi tải thông tin profiles từ Supabase:', error.message);
      return null;
    }

    if (data) {
      const overrides = getProfileOverrides(data.email || data.id);
      const isUserAdmin = data.role === 'admin' || isAccountAdmin(data.email);
      const isHai =
        data.email?.trim().toLowerCase() === 'haivannong2007@gmail.com' ||
        data.email?.trim().toLowerCase() === 'haivanong2007@gmail.com';
      return {
        uid: data.id,
        email: data.email,
        displayName:
          overrides.displayName ||
          data.display_name ||
          (isHai ? 'Nông Văn Hải (Admin)' : isUserAdmin ? 'Ban Cán Sự 11A10 (Admin)' : 'Thành viên 11A10'),
        photoURL: overrides.photoURL !== undefined ? overrides.photoURL : (data.photo_url || null),
        role: isUserAdmin ? 'admin' : (data.role || 'member'),
        classId: data.class_id || '11A10',
        status: data.status || 'active',
        phoneNumber: overrides.phoneNumber !== undefined ? overrides.phoneNumber : (data.phone_number || undefined),
        bio: overrides.bio !== undefined ? overrides.bio : (data.bio || (isUserAdmin ? 'Quản trị viên lớp 11A10 - THPT Cát Tiên' : undefined)),
        bannerCustomUrl: overrides.bannerCustomUrl,
        bannerTheme: overrides.bannerTheme,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }
    return null;
  } catch (error) {
    console.error('Lỗi khi tải thông tin người dùng từ Supabase:', error);
    return null;
  }
}

/**
 * Đăng nhập bằng Google qua Supabase OAuth
 */
export async function signInWithGoogle(): Promise<User | void> {
  try {
    sessionStorage.removeItem('just_logged_out');
  } catch {}

  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      throw new Error(error.message || 'Đăng nhập Google thất bại');
    }
    return;
  }

  // Fallback chỉ chạy khi ứng dụng chưa cấu hình Supabase (chế độ offline)
  const googleUser: User = {
    uid: 'google-member-11a10',
    email: 'hocsinh.google@11a10.edu.vn',
    displayName: 'Học sinh 11A10',
    photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    bio: 'Học sinh lớp 11A10 - THPT Cát Tiên',
    role: 'member',
    classId: '11A10',
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem('auth_user_11a10', JSON.stringify(googleUser));
  useAuthStore.getState().setUser(googleUser);
  return googleUser;
}

/**
 * Danh sách tài khoản mẫu chỉ dùng khi chưa cấu hình Supabase (offline mode)
 */
export const DEMO_ACCOUNTS = {
  admin: {
    email: 'admin@11a10.edu.vn',
    passwords: ['admin123', 'admin123456'],
    user: {
      uid: 'admin-11a10-master-uid',
      email: 'admin@11a10.edu.vn',
      displayName: 'Ban Cán Sự 11A10 (Admin)',
      photoURL: null,
      role: 'admin' as const,
      classId: '11A10',
      status: 'active' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
  member: {
    email: 'hocsinh@11a10.edu.vn',
    passwords: ['123456', 'hocsinh123'],
    user: {
      uid: 'member-11a10-test-uid',
      email: 'hocsinh@11a10.edu.vn',
      displayName: 'Học sinh 11A10',
      photoURL: null,
      role: 'member' as const,
      classId: '11A10',
      status: 'active' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
};

/**
 * Đăng nhập bằng Email và Mật khẩu qua Supabase Auth
 */
export async function signInWithEmail(email: string, pass: string): Promise<User> {
  try {
    sessionStorage.removeItem('just_logged_out');
  } catch {}

  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = pass.trim();

  if (!cleanEmail || !cleanPass) {
    throw new Error('Vui lòng nhập đầy đủ email và mật khẩu');
  }

  // Nếu chưa cấu hình Supabase (chế độ offline), kiểm tra mật khẩu với DEMO_ACCOUNTS
  if (!isSupabaseConfigured) {
    const matchedDemo = Object.values(DEMO_ACCOUNTS).find(
      (acc) => acc.email === cleanEmail && acc.passwords.includes(cleanPass)
    );
    if (!matchedDemo) {
      throw new Error('Email hoặc mật khẩu không chính xác');
    }
    const demoUser = { ...matchedDemo.user, updatedAt: new Date().toISOString() };
    localStorage.setItem('auth_user_11a10', JSON.stringify(demoUser));
    useAuthStore.getState().setUser(demoUser);
    return demoUser;
  }

  // Bắt buộc xác thực mật khẩu qua Supabase Auth
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPass,
  });

  if (error) {
    throw new Error('Email hoặc mật khẩu không chính xác');
  }

  if (!data.user) {
    throw new Error('Không tìm thấy tài khoản người dùng');
  }

  // Tải hồ sơ và quyền hạn thật từ bảng `profiles` trên Supabase
  const userProfile = await getCurrentUser(data.user.id);
  const isUserAdmin = userProfile?.role === 'admin' || isAccountAdmin(data.user.email);
  const isHai =
    cleanEmail === 'haivannong2007@gmail.com' ||
    cleanEmail === 'haivanong2007@gmail.com';

  const finalUser: User = userProfile
    ? {
        ...userProfile,
        role: isUserAdmin ? 'admin' : userProfile.role,
      }
    : {
        uid: data.user.id,
        email: data.user.email || null,
        displayName:
          data.user.user_metadata?.display_name ||
          (isHai ? 'Nông Văn Hải (Admin)' : isUserAdmin ? 'Ban Cán Sự 11A10 (Admin)' : cleanEmail.split('@')[0]) ||
          'Thành viên 11A10',
        photoURL: data.user.user_metadata?.avatar_url || null,
        role: isUserAdmin ? 'admin' : 'member',
        classId: '11A10',
        status: 'active',
      };

  localStorage.setItem('auth_user_11a10', JSON.stringify(finalUser));
  useAuthStore.getState().setUser(finalUser);
  return finalUser;
}

/**
 * Đăng ký tài khoản mới bằng Email và Mật khẩu qua Supabase Auth
 */
export async function signUpWithEmail(
  email: string,
  pass: string,
  displayName: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = pass.trim();

  if (!isSupabaseConfigured) {
    const newUser: User = {
      uid: `member-${Date.now()}`,
      email: cleanEmail,
      displayName: displayName.trim() || cleanEmail.split('@')[0],
      photoURL: null,
      role: 'member',
      classId: '11A10',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem('auth_user_11a10', JSON.stringify(newUser));
    useAuthStore.getState().setUser(newUser);
    return newUser;
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: cleanPass,
    options: {
      data: {
        display_name: displayName.trim(),
        role: 'member',
        class_id: '11A10',
      },
    },
  });

  if (error) {
    throw new Error(error.message || 'Đăng ký tài khoản thất bại');
  }

  if (!data.user) {
    throw new Error('Không thể khởi tạo tài khoản');
  }

  const newUser: User = {
    uid: data.user.id,
    email: cleanEmail,
    displayName: displayName.trim(),
    photoURL: null,
    role: 'member',
    classId: '11A10',
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await supabase.from('profiles').upsert({
      id: data.user.id,
      email: cleanEmail,
      display_name: displayName.trim(),
      role: 'member',
      class_id: '11A10',
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  } catch {}

  return newUser;
}

/**
 * Đổi mật khẩu thực sự thông qua Supabase Auth
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự');
  }

  if (!isSupabaseConfigured) {
    throw new Error('Chức năng đổi mật khẩu yêu cầu kết nối Supabase');
  }

  const { data: { user: authUser } } = await supabase.auth.getUser();
  if (!authUser) {
    throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
  }

  // Xác thực lại mật khẩu hiện tại nếu người dùng đăng nhập bằng email
  if (authUser.email && currentPassword) {
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: authUser.email,
      password: currentPassword,
    });
    if (verifyErr) {
      throw new Error('Mật khẩu hiện tại không chính xác');
    }
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message || 'Không thể cập nhật mật khẩu');
  }
}

/**
 * Đăng xuất tài khoản
 */
export async function signOut(): Promise<void> {
  try {
    sessionStorage.setItem('just_logged_out', 'true');
  } catch {}

  localStorage.removeItem('auth_user_11a10');

  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('sb-') || key.includes('auth-token')) {
        localStorage.removeItem(key);
      }
    });
  } catch {}

  useAuthStore.getState().clearUser();

  if (isSupabaseConfigured) {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch (error) {
      console.warn('Lỗi đăng xuất Supabase:', error);
    }
  }
}

/**
 * Gửi email yêu cầu đặt lại mật khẩu
 */
export async function resetPassword(email: string): Promise<void> {
  if (!isSupabaseConfigured) {
    return;
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/ca-nhan`,
  });

  if (error) {
    throw new Error(error.message || 'Không thể gửi email đặt lại mật khẩu');
  }
}

/**
 * Cập nhật thông tin hồ sơ người dùng
 */
export async function updateUserProfile(partial: Partial<User>): Promise<User | null> {
  const currentUser = useAuthStore.getState().user;
  const userIdentifier = currentUser?.email || currentUser?.uid || 'guest';

  saveProfileOverrides(userIdentifier, partial);
  if (currentUser?.email && currentUser.email.toLowerCase() !== userIdentifier.toLowerCase()) {
    saveProfileOverrides(currentUser.email, partial);
  }

  useAuthStore.getState().updateUser(partial);
  const updatedUser = useAuthStore.getState().user;

  if (isSupabaseConfigured) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const metaUpdates: Record<string, any> = {};
        if (partial.displayName !== undefined) metaUpdates.display_name = partial.displayName;
        if (
          typeof partial.photoURL === 'string' &&
          (partial.photoURL.startsWith('http://') || partial.photoURL.startsWith('https://'))
        ) {
          metaUpdates.avatar_url = partial.photoURL;
        }

        if (Object.keys(metaUpdates).length > 0) {
          try {
            await supabase.auth.updateUser({ data: metaUpdates });
          } catch (e) {
            console.warn('Supabase auth updateUser metadata notice:', e);
          }
        }

        const profileUpdates: Record<string, any> = {
          id: session.user.id,
          updated_at: new Date().toISOString(),
        };
        if (partial.displayName !== undefined) profileUpdates.display_name = partial.displayName;
        if (partial.photoURL !== undefined) {
          if (
            partial.photoURL === null ||
            (typeof partial.photoURL === 'string' &&
              (partial.photoURL.startsWith('http') || partial.photoURL === '' || partial.photoURL.length < 500))
          ) {
            profileUpdates.photo_url = partial.photoURL;
          }
        }
        if (partial.phoneNumber !== undefined) profileUpdates.phone_number = partial.phoneNumber;
        if (partial.bio !== undefined) profileUpdates.bio = partial.bio;

        try {
          const { error: upsertErr } = await supabase.from('profiles').upsert(profileUpdates);
          if (upsertErr) {
            console.warn('Supabase profiles update notice:', upsertErr.message);
          }
        } catch (err) {
          console.warn('Lỗi gọi bảng profiles:', err);
        }
      }
    } catch (err) {
      console.warn('Lỗi đồng bộ hồ sơ lên Supabase:', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('11a10_profile_updated', { detail: updatedUser }));
  }

  return updatedUser;
}
