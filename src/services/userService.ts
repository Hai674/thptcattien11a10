import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc,
} from 'firebase/firestore';
import { User, Role, UserStatus } from '@/types';
import { auth, db, isFirebaseConfigured } from '@/firebase/config';

const STORAGE_KEY = '11a10_registered_users';

function formatUserError(err: unknown, fallback: string): Error {
  const code = (err as { code?: string })?.code;
  if (code === 'permission-denied') {
    return new Error('Tài khoản hiện tại không có quyền quản lý người dùng. Hãy đăng nhập bằng email quản trị.');
  }
  return new Error(fallback);
}

export function loadUsersFromStorage(): User[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Lỗi khi tải users từ storage:', error);
    return [];
  }
}

export function saveUsersToStorage(users: User[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch (error) {
    console.error('Lỗi khi lưu users vào storage:', error);
  }
}

export async function fetchUsersFromFirestore(): Promise<User[]> {
  if (!isFirebaseConfigured || !auth.currentUser) return [];
  const [publicSnap, privateSnap] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'users_private')).catch(() => null),
  ]);

  const privateMap = new Map<string, { email?: string; phoneNumber?: string }>();
  if (privateSnap) {
    for (const d of privateSnap.docs) {
      const row = d.data();
      privateMap.set(d.id, {
        email: row.email ? String(row.email) : undefined,
        phoneNumber: row.phoneNumber ? String(row.phoneNumber) : undefined,
      });
    }
  }

  const users: User[] = publicSnap.docs.map((d) => {
    const row = d.data();
    const priv = privateMap.get(d.id);
    return {
      uid: String(row.uid || d.id),
      email: priv?.email || null,
      displayName: row.displayName ? String(row.displayName) : 'Thành viên 11A10',
      photoURL: row.photoURL ? String(row.photoURL) : null,
      role: row.role === 'admin' ? 'admin' : 'member',
      classId: String(row.classId || '11A10'),
      status: (row.status === 'blocked' || row.status === 'pending' ? row.status : 'active') as UserStatus,
      phoneNumber: priv?.phoneNumber,
      bio: row.bio ? String(row.bio) : undefined,
      createdAt: row.createdAt ? String(row.createdAt) : undefined,
      updatedAt: row.updatedAt ? String(row.updatedAt) : undefined,
    };
  });

  saveUsersToStorage(users);
  return users;
}

export async function updateUserRoleInFirestore(uid: string, role: Role): Promise<void> {
  if (!isFirebaseConfigured || !auth.currentUser) {
    throw new Error('Vui lòng đăng nhập bằng tài khoản quản trị để đổi vai trò.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Lỗi cập nhật vai trò người dùng:', err);
    throw formatUserError(err, 'Không thể cập nhật vai trò người dùng trên máy chủ.');
  }
}

export async function updateUserStatusInFirestore(uid: string, status: UserStatus): Promise<void> {
  if (!isFirebaseConfigured || !auth.currentUser) {
    throw new Error('Vui lòng đăng nhập bằng tài khoản quản trị để cập nhật trạng thái.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Lỗi cập nhật trạng thái người dùng:', err);
    throw formatUserError(err, 'Không thể cập nhật trạng thái người dùng trên máy chủ.');
  }
}

export async function deleteUserFromFirestore(uid: string): Promise<void> {
  if (!isFirebaseConfigured || !auth.currentUser) {
    throw new Error('Vui lòng đăng nhập bằng tài khoản quản trị để xóa tài khoản.');
  }
  try {
    await deleteDoc(doc(db, 'users', uid));
    await deleteDoc(doc(db, 'users_private', uid)).catch(() => {});
  } catch (err) {
    console.error('Lỗi xóa người dùng trên Firestore:', err);
    throw formatUserError(err, 'Không thể xóa tài khoản trên máy chủ.');
  }
}
