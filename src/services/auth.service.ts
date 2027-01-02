import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile as fbUpdateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  signOut as fbSignOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
  OperationType,
  handleFirestoreError,
} from '@/firebase/config';
import { User } from '@/types';
import { useAuthStore } from '@/store/authStore';

export const OVERRIDES_STORAGE_KEY = '11a10_user_profile_overrides';
export const ACTIVE_PROFILE_KEY = '11a10_active_profile';

export const ADMIN_EMAILS: string[] = [
  'nongvanhai2007210@gmail.com',
  'hainong2010@gmail.com',
];

export function isAccountAdmin(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Lưu vào LocalStorage an toàn với cơ chế tự động dọn dẹp cache nếu chạm hạn mức Quota 5MB
 */
export function safeSetItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`Cảnh báo QuotaExceededError khi lưu ${key}:`, err);
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && (k.includes('cache') || k.startsWith('11a10_temp'))) {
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

export function getProfileOverrides(identifier?: string | null): Partial<User> {
  if (typeof window === 'undefined') return {};
  try {
    if (identifier) {
      const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
      if (!raw) return {};
      try {
        const map = JSON.parse(raw);
        const cleanId = identifier.toLowerCase();
        if (map[cleanId] && typeof map[cleanId] === 'object') {
          return { ...map[cleanId] };
        }
      } catch {}
      return {};
    }

    const activeRaw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (activeRaw) {
      try {
        const parsedActive = JSON.parse(activeRaw);
        if (parsedActive && typeof parsedActive === 'object') {
          return { ...parsedActive };
        }
      } catch {}
    }
    return {};
  } catch {
    return {};
  }
}

export function saveProfileOverrides(identifier: string, partial: Partial<User>): void {
  if (typeof window === 'undefined') return;
  try {
    let currentActive: Partial<User> = {};
    const activeRaw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (activeRaw) {
      try {
        currentActive = JSON.parse(activeRaw);
      } catch {}
    }
    safeSetItem(
      ACTIVE_PROFILE_KEY,
      JSON.stringify({ ...currentActive, ...partial, updatedAt: new Date().toISOString() })
    );

    if (identifier) {
      const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
      let map: Record<string, Partial<User>> = {};
      if (raw) {
        try {
          map = JSON.parse(raw);
        } catch {}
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

function isSafeHttpUrl(url?: string | null): boolean {
  return Boolean(url && (url.startsWith('https://') || url.startsWith('http://')));
}

async function ensureUserDocs(
  uid: string,
  email: string | null,
  displayName: string,
  photoURL: string | null
): Promise<User> {
  const now = new Date().toISOString();
  const isUserAdmin = isAccountAdmin(email);
  const publicRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users_private', uid);

  let publicData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(publicRef);
    if (snap.exists()) {
      publicData = snap.data();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  let privateData: Record<string, unknown> | null = null;
  try {
    const privSnap = await getDoc(privateRef);
    if (privSnap.exists()) {
      privateData = privSnap.data();
    }
  } catch (err) {
    console.warn('Không đọc được users_private:', err);
  }

  if (!publicData) {
    const newPublic: Record<string, unknown> = {
      uid,
      displayName: (displayName || 'Thành viên 11A10').slice(0, 120),
      photoURL: isSafeHttpUrl(photoURL) ? photoURL : null,
      role: isUserAdmin ? 'admin' : 'member',
      classId: '11A10',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(publicRef, newPublic);
      publicData = newPublic;
    } catch (err) {
      console.warn('Không tạo được hồ sơ users trên Firestore:', err);
      publicData = newPublic;
    }
  }

  if (!privateData) {
    const newPrivate: Record<string, unknown> = {
      uid,
      email: email || '',
      updatedAt: now,
    };
    try {
      await setDoc(privateRef, newPrivate);
      privateData = newPrivate;
    } catch (err) {
      console.warn('Không tạo được users_private trên Firestore:', err);
    }
  }

  const overrides = getProfileOverrides(email || uid);
  const role = isUserAdmin || publicData.role === 'admin' ? 'admin' : 'member';
  return {
    uid,
    email: (privateData?.email as string) || email || null,
    displayName: overrides.displayName || (publicData.displayName as string) || displayName || 'Thành viên 11A10',
    photoURL: overrides.photoURL !== undefined ? overrides.photoURL : ((publicData.photoURL as string | null) ?? photoURL ?? null),
    role,
    classId: (publicData.classId as string) || '11A10',
    status: ((publicData.status as User['status']) || 'active'),
    phoneNumber: overrides.phoneNumber ?? (privateData?.phoneNumber as string | undefined),
    bio: overrides.bio ?? (publicData.bio as string | undefined),
    bannerCustomUrl: overrides.bannerCustomUrl,
    bannerTheme: overrides.bannerTheme,
    createdAt: (publicData.createdAt as string) || now,
    updatedAt: (publicData.updatedAt as string) || now,
  };
}

/**
 * Lấy thông tin chi tiết của người dùng từ Firestore (`users` + `users_private`)
 */
export async function getCurrentUser(uid?: string): Promise<User | null> {
  if (!isFirebaseConfigured) return null;
  const fbUser = auth.currentUser;
  const targetUid = uid || fbUser?.uid;
  if (!targetUid) return null;

  try {
    return await ensureUserDocs(
      targetUid,
      fbUser?.email || null,
      fbUser?.displayName || fbUser?.email?.split('@')[0] || 'Thành viên 11A10',
      fbUser?.photoURL || null
    );
  } catch (err) {
    console.warn('Lỗi khi tải thông tin user từ Firestore:', err);
    return null;
  }
}

/**
 * Đăng nhập bằng Google qua Firebase Auth (signInWithPopup)
 */
export async function signInWithGoogle(): Promise<User | void> {
  try {
    sessionStorage.removeItem('just_logged_out');
  } catch {}

  if (!isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình');
  }

  // Firebase Auth pre-authorizes localhost, not 127.0.0.1
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  let fbUser;
  try {
    const credential = await signInWithPopup(auth, provider);
    fbUser = credential.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        `Tên miền "${window.location.hostname}" chưa được cấp phép trong Firebase Auth. Vui lòng thêm vào Authorized domains.`
      );
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup cho trang web này rồi thử lại.'
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Bạn đã đóng cửa sổ đăng nhập Google.');
    }
    throw err;
  }

  const finalUser = await ensureUserDocs(
    fbUser.uid,
    fbUser.email,
    fbUser.displayName || fbUser.email?.split('@')[0] || 'Học sinh 11A10',
    fbUser.photoURL
  );
  localStorage.setItem('auth_user_11a10', JSON.stringify(finalUser));
  useAuthStore.getState().setUser(finalUser);
  return finalUser;
}

/**
 * Đăng nhập bằng Email và Mật khẩu qua Firebase Auth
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

  const credential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
  const fbUser = credential.user;
  const finalUser = await ensureUserDocs(
    fbUser.uid,
    fbUser.email,
    fbUser.displayName || cleanEmail.split('@')[0],
    fbUser.photoURL
  );

  localStorage.setItem('auth_user_11a10', JSON.stringify(finalUser));
  useAuthStore.getState().setUser(finalUser);
  return finalUser;
}

/**
 * Đăng ký tài khoản mới bằng Email và Mật khẩu qua Firebase Auth
 */
export async function signUpWithEmail(
  email: string,
  pass: string,
  displayName: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = pass.trim();
  const cleanName = displayName.trim() || cleanEmail.split('@')[0];

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
  const fbUser = credential.user;
  try {
    await fbUpdateProfile(fbUser, { displayName: cleanName });
  } catch {}

  const finalUser = await ensureUserDocs(fbUser.uid, fbUser.email, cleanName, null);
  localStorage.setItem('auth_user_11a10', JSON.stringify(finalUser));
  useAuthStore.getState().setUser(finalUser);
  return finalUser;
}

/**
 * Đổi mật khẩu qua Firebase Auth
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự');
  }
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
  }
  if (fbUser.email && currentPassword) {
    const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
    await reauthenticateWithCredential(fbUser, cred);
  }
  await updatePassword(fbUser, newPassword);
}

/**
 * Đăng xuất tài khoản
 */
export async function signOut(): Promise<void> {
  try {
    sessionStorage.setItem('just_logged_out', 'true');
  } catch {}
  localStorage.removeItem('auth_user_11a10');
  localStorage.removeItem(ACTIVE_PROFILE_KEY);
  useAuthStore.getState().clearUser();

  if (isFirebaseConfigured) {
    try {
      await fbSignOut(auth);
    } catch (error) {
      console.warn('Lỗi đăng xuất Firebase:', error);
    }
  }
}

/**
 * Gửi email yêu cầu đặt lại mật khẩu
 */
export async function resetPassword(email: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Cập nhật thông tin hồ sơ người dùng
 */
export async function updateUserProfile(partial: Partial<User>): Promise<User | null> {
  const currentUser = useAuthStore.getState().user;
  const userIdentifier = currentUser?.email || currentUser?.uid || 'guest';

  saveProfileOverrides(userIdentifier, partial);
  useAuthStore.getState().updateUser(partial);
  const updatedUser = useAuthStore.getState().user;

  const fbUser = auth.currentUser;
  if (isFirebaseConfigured && fbUser) {
    const now = new Date().toISOString();
    try {
      const publicPayload: Record<string, unknown> = {
        uid: fbUser.uid,
        displayName: (updatedUser?.displayName || fbUser.displayName || 'Thành viên 11A10').slice(0, 120),
        photoURL: isSafeHttpUrl(updatedUser?.photoURL) ? updatedUser?.photoURL : null,
        role: updatedUser?.role === 'admin' ? 'admin' : 'member',
        classId: '11A10',
        status: updatedUser?.status || 'active',
        updatedAt: now,
      };
      if (updatedUser?.bio !== undefined) {
        publicPayload.bio = updatedUser.bio.slice(0, 500);
      }
      await setDoc(doc(db, 'users', fbUser.uid), publicPayload, { merge: true });

      const privPayload: Record<string, unknown> = {
        uid: fbUser.uid,
        email: fbUser.email || '',
        updatedAt: now,
      };
      if (partial.phoneNumber !== undefined) {
        privPayload.phoneNumber = partial.phoneNumber.slice(0, 32);
      }
      await setDoc(doc(db, 'users_private', fbUser.uid), privPayload, { merge: true });
    } catch (err) {
      console.warn('Lỗi đồng bộ hồ sơ lên Firestore:', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('11a10_profile_updated', { detail: updatedUser }));
  }
  return updatedUser;
}
