import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { LibraryItem } from '@/types';
import { db, isFirebaseConfigured } from '@/firebase/config';

const STORAGE_KEY = '11a10_library_items';

function mapLibraryDoc(id: string, row: Record<string, unknown>): LibraryItem {
  const name = String(row.name || '');
  return {
    id: String(row.id || id),
    name,
    category: String(row.category || 'Tài liệu') as LibraryItem['category'],
    subject: String(row.subject || 'Chung'),
    fileUrl: String(row.fileUrl || ''),
    storagePath: `library/${row.category || 'Tài liệu'}/${name}`,
    fileType: name.split('.').pop() || 'pdf',
    fileSize: typeof row.fileSize === 'number' ? row.fileSize : 0,
    description: String(row.description || ''),
    uploadedBy: String(row.uploadedBy || 'Ban Cán Sự 11A10'),
    uploadedAt: String(row.uploadedAt || ''),
    downloads: 0,
  };
}

export function isValidLibraryUrl(url: string): boolean {
  if (!url) return true;
  return (url.startsWith('https://') || url.startsWith('http://')) && url.length <= 2048;
}

export function toLibraryFirestoreDoc(item: LibraryItem): Record<string, unknown> {
  const name = item.name.trim().slice(0, 240);
  if (!name) {
    throw new Error('Vui lòng nhập tên tài liệu.');
  }
  const cleanUrl = (item.fileUrl || '').trim();
  if (cleanUrl && !isValidLibraryUrl(cleanUrl)) {
    throw new Error('Đường dẫn tài liệu phải bắt đầu bằng https:// hoặc http://.');
  }
  return {
    id: item.id.slice(0, 128),
    name,
    category: (item.category || 'Tài liệu').trim().slice(0, 80),
    subject: (item.subject || 'Chung').trim().slice(0, 80),
    fileSize: Math.max(0, Math.min(104857600, Math.floor(Number(item.fileSize) || 0))),
    fileUrl: cleanUrl.slice(0, 2048),
    description: (item.description || '').trim().slice(0, 2000),
    uploadedBy: (item.uploadedBy || 'Ban Cán Sự 11A10').trim().slice(0, 120),
    uploadedAt: String(item.uploadedAt || new Date().toISOString()).slice(0, 64),
  };
}

function formatLibraryError(err: unknown, fallback: string): Error {
  const code = (err as { code?: string })?.code;
  if (code === 'permission-denied') {
    return new Error('Tài khoản hiện tại không có quyền cập nhật thư viện. Hãy đăng nhập bằng email quản trị.');
  }
  return new Error(fallback);
}

/**
 * Tải danh sách tài liệu từ localStorage
 */
export function loadLibraryFromStorage(): LibraryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const cleaned = parsed.filter((it: LibraryItem) => {
      const isDemo =
        it.id === 'lib-1' ||
        it.id === 'lib-2' ||
        it.id === 'lib-3' ||
        it.name.toLowerCase().includes('demo') ||
        it.name.toLowerCase().includes('sample');
      return !isDemo;
    });

    if (cleaned.length !== parsed.length) {
      saveLibraryToStorage(cleaned);
    }

    return cleaned;
  } catch (error) {
    console.error('Lỗi khi tải tài liệu thư viện:', error);
    return [];
  }
}

export function saveLibraryToStorage(items: LibraryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('Lỗi khi lưu tài liệu thư viện:', error);
  }
}

export async function fetchLibraryFromSupabase(): Promise<LibraryItem[]> {
  const local = loadLibraryFromStorage();
  if (!isFirebaseConfigured) return local;

  try {
    const q = query(collection(db, 'library_items'), orderBy('uploadedAt', 'desc'));
    const snap = await getDocs(q);
    const mapped = snap.docs.map((d) => mapLibraryDoc(d.id, d.data()));
    saveLibraryToStorage(mapped);
    return mapped;
  } catch (err) {
    console.warn('Không tải được thư viện từ Firestore:', err);
    return local;
  }
}

export function subscribeLibraryItems(
  onData: (items: LibraryItem[]) => void
): () => void {
  if (!isFirebaseConfigured) return () => {};
  const q = query(collection(db, 'library_items'), orderBy('uploadedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs.map((d) => mapLibraryDoc(d.id, d.data()));
      saveLibraryToStorage(mapped);
      onData(mapped);
    },
    (err) => {
      console.warn('Lỗi theo dõi thư viện Firestore:', err);
    }
  );
}

export async function addLibraryItemToSupabase(item: LibraryItem): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình nên tài liệu chưa thể đồng bộ lên website.');
  }
  const docData = toLibraryFirestoreDoc(item);
  try {
    await setDoc(doc(db, 'library_items', item.id), docData);
  } catch (err) {
    console.error('Lỗi lưu tài liệu lên Firestore:', err);
    throw formatLibraryError(err, 'Không thể lưu tài liệu lên máy chủ. Vui lòng thử lại.');
  }
}

export async function deleteLibraryItemFromSupabase(id: string): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase chưa được cấu hình nên không thể xóa tài liệu trên website.');
  }
  try {
    await deleteDoc(doc(db, 'library_items', id));
  } catch (err) {
    console.error('Lỗi xóa tài liệu trên Firestore:', err);
    throw formatLibraryError(err, 'Không thể xóa tài liệu trên máy chủ. Vui lòng thử lại.');
  }
}

/**
 * Tải xuống hoặc mở liên kết tài liệu
 */
export function triggerDocumentDownload(item: LibraryItem): void {
  if (item.fileUrl && (item.fileUrl.startsWith('https://') || item.fileUrl.startsWith('http://'))) {
    const a = document.createElement('a');
    a.href = item.fileUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const content = `TÀI LIỆU HỌC TẬP LỚP 11A10 - THPT CÁT TIÊN\n\nTên tệp: ${item.name}\nPhân loại: ${item.category}\nMôn học: ${item.subject}\nNgười đăng: ${item.uploadedBy}\nNgày đăng: ${item.uploadedAt}\n\nGhi chú: ${item.description || 'Tệp chưa có đường dẫn đính kèm'}\n`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = item.name.endsWith('.txt') ? item.name : `${item.name}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
