import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { Announcement } from '@/types';
import { db, isFirebaseConfigured } from '@/firebase/config';

const STORAGE_KEY = '11a10_announcements_list';

export const OFFICIAL_WELCOME_ANNOUNCEMENT: Announcement = {
  id: 'anc-official-welcome',
  title: 'Chào mừng năm học mới 2026 - 2027 • Tập thể Lớp 11A10',
  content: `Kính gửi toàn thể các bạn học sinh lớp 11A10 trường THPT Cát Tiên,

Chào mừng năm học 2026 - 2027! Chi đoàn 11A10 cùng chung mục tiêu đoàn kết, nỗ lực thi đua học tập tốt và xây dựng tập thể lớp vững mạnh.

- Theo dõi Thời khóa biểu hàng tuần trên website để nắm rõ lịch học 4 tiết Sáng và 4 tiết Chiều (bắt đầu lúc 14:00).
- Cập nhật thông tin học sinh và tham gia chia sẻ khoảnh khắc kỷ niệm thanh xuân của lớp.

Chúc cả lớp 11A10 một năm học ngập tràn niềm vui và gặt hái nhiều thành tích rực rỡ!`,
  priority: 'normal',
  createdAt: '2026-09-05T07:00:00.000Z',
  updatedAt: '2026-09-05T07:00:00.000Z',
  authorId: 'admin',
  authorName: 'Ban Cán Sự & GVCN',
  views: 0,
};

function mapAnnouncementDoc(id: string, row: Record<string, unknown>): Announcement {
  return {
    id: String(row.id || id),
    title: String(row.title || ''),
    content: String(row.content || ''),
    priority: row.priority === 'urgent' ? 'urgent' : 'normal',
    authorId: String(row.authorId || 'admin'),
    authorName: String(row.authorName || 'Ban Cán Sự 11A10'),
    views: typeof row.views === 'number' ? row.views : 0,
    createdAt: String(row.createdAt || ''),
    updatedAt: String(row.updatedAt || ''),
  };
}

export function toAnnouncementFirestoreDoc(
  a: Announcement,
  isCreate: boolean
): Record<string, unknown> {
  const title = a.title.trim().slice(0, 240);
  const content = a.content.trim().slice(0, 10000);
  const authorId = (a.authorId || 'admin').trim().slice(0, 128);
  const authorName = (a.authorName || 'Ban Cán Sự 11A10').trim().slice(0, 120);
  if (!title || !content) {
    throw new Error('Vui lòng nhập đầy đủ tiêu đề và nội dung.');
  }
  return {
    id: a.id.slice(0, 128),
    title,
    content,
    priority: a.priority === 'urgent' ? 'urgent' : 'normal',
    authorId,
    authorName,
    // firestore.rules requires views == 0 on create.
    views: isCreate ? 0 : Math.max(0, Math.min(10000000, Math.floor(Number(a.views) || 0))),
    createdAt: String(a.createdAt || new Date().toISOString()).slice(0, 64),
    updatedAt: String(a.updatedAt || new Date().toISOString()).slice(0, 64),
  };
}

function formatSyncError(err: unknown, fallback: string): Error {
  const code = (err as { code?: string })?.code;
  if (code === 'permission-denied') {
    return new Error('Tài khoản hiện tại không có quyền cập nhật thông báo. Hãy đăng nhập bằng email quản trị.');
  }
  return new Error(fallback);
}

export function loadAnnouncementsFromStorage(): Announcement[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    const initial = [OFFICIAL_WELCOME_ANNOUNCEMENT];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    if (
      list.length > 0 &&
      list.some((a) => a.id === 'anc-1' || a.id === 'anc-2' || a.id === 'anc-3')
    ) {
      const cleaned = list.filter((a) => a.id !== 'anc-1' && a.id !== 'anc-2' && a.id !== 'anc-3');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      return cleaned;
    }
    return list;
  } catch {
    return [];
  }
}

export function saveAnnouncementsToStorage(list: Announcement[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export async function fetchAnnouncementsFromSupabase(): Promise<Announcement[]> {
  const local = loadAnnouncementsFromStorage();
  if (!isFirebaseConfigured) return local;

  try {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    const mapped = snap.docs.map((d) => mapAnnouncementDoc(d.id, d.data()));
    saveAnnouncementsToStorage(mapped);
    return mapped;
  } catch (err) {
    console.warn('Không tải được thông báo từ Firestore:', err);
    return local;
  }
}

export async function fetchAnnouncementById(id: string): Promise<Announcement | null> {
  if (!isFirebaseConfigured) {
    return loadAnnouncementsFromStorage().find((a) => a.id === id) || null;
  }
  try {
    const snap = await getDoc(doc(db, 'announcements', id));
    if (!snap.exists()) return null;
    return mapAnnouncementDoc(snap.id, snap.data());
  } catch {
    return loadAnnouncementsFromStorage().find((a) => a.id === id) || null;
  }
}

export function subscribeAnnouncements(
  onData: (items: Announcement[]) => void
): () => void {
  if (!isFirebaseConfigured) return () => {};
  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs.map((d) => mapAnnouncementDoc(d.id, d.data()));
      saveAnnouncementsToStorage(mapped);
      onData(mapped);
    },
    (err) => {
      console.warn('Lỗi theo dõi thông báo Firestore:', err);
    }
  );
}

export async function upsertAnnouncementToSupabase(
  a: Announcement,
  isCreate = false
): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình nên thông báo chưa thể đồng bộ lên website.');
  }
  try {
    const ref = doc(db, 'announcements', a.id);
    // Guard against editing a locally seeded doc (e.g., cached views: 37) that doesn't exist in Firestore yet.
    let treatAsCreate = isCreate;
    if (!treatAsCreate) {
      const existing = await getDoc(ref);
      if (!existing.exists()) treatAsCreate = true;
    }
    await setDoc(ref, toAnnouncementFirestoreDoc(a, treatAsCreate));
  } catch (err) {
    console.error('Lỗi đồng bộ thông báo lên Firestore:', err);
    throw formatSyncError(err, 'Không thể đồng bộ thông báo lên máy chủ. Vui lòng thử lại.');
  }
}

export async function deleteAnnouncementFromSupabase(id: string): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình nên không thể xóa thông báo trên website.');
  }
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    console.error('Lỗi xóa thông báo trên Firestore:', err);
    throw formatSyncError(err, 'Không thể xóa thông báo trên máy chủ. Vui lòng thử lại.');
  }
}
