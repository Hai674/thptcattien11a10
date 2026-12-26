import { collection, deleteDoc, doc, getDocs, orderBy, query, setDoc } from 'firebase/firestore';
import { LibraryItem } from '@/types';
import { db, isFirebaseConfigured } from '@/firebase/config';

const STORAGE_KEY = '11a10_library_items';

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
    if (snap.empty) return local;

    const mapped: LibraryItem[] = snap.docs.map((d) => {
      const row = d.data();
      return {
        id: String(row.id || d.id),
        name: String(row.name || ''),
        category: String(row.category || 'Tài liệu') as LibraryItem['category'],
        subject: String(row.subject || 'Chung'),
        fileUrl: String(row.fileUrl || ''),
        storagePath: `library/${row.category || 'Tài liệu'}/${row.name}`,
        fileType: String(row.name || '').split('.').pop() || 'pdf',
        fileSize: typeof row.fileSize === 'number' ? row.fileSize : 0,
        description: String(row.description || ''),
        uploadedBy: String(row.uploadedBy || 'Ban Cán Sự 11A10'),
        uploadedAt: String(row.uploadedAt || ''),
        downloads: 0,
      };
    });

    saveLibraryToStorage(mapped);
    return mapped;
  } catch {
    return local;
  }
}

export function addLibraryItemToStorage(item: LibraryItem): LibraryItem[] {
  const current = loadLibraryFromStorage();
  const next = [item, ...current];
  saveLibraryToStorage(next);

  if (isFirebaseConfigured) {
    const docData: Record<string, unknown> = {
      id: item.id,
      name: item.name.slice(0, 240),
      category: item.category.slice(0, 80),
      subject: (item.subject || 'Chung').slice(0, 80),
      fileSize: Math.max(0, Math.min(104857600, Math.floor(Number(item.fileSize) || 0))),
      description: (item.description || '').slice(0, 2000),
      uploadedBy: (item.uploadedBy || 'Ban Cán Sự 11A10').slice(0, 120),
      uploadedAt: String(item.uploadedAt || new Date().toISOString()),
    };
    if (item.fileUrl && (item.fileUrl.startsWith('https://') || item.fileUrl.startsWith('http://'))) {
      docData.fileUrl = item.fileUrl.slice(0, 2048);
    }
    setDoc(doc(db, 'library_items', item.id), docData).catch((err) => {
      console.warn('Lỗi lưu tài liệu lên Firestore:', err);
    });
  }

  return next;
}

export function deleteLibraryItemFromStorage(id: string): LibraryItem[] {
  const current = loadLibraryFromStorage();
  const next = current.filter((it) => it.id !== id);
  saveLibraryToStorage(next);

  if (isFirebaseConfigured) {
    deleteDoc(doc(db, 'library_items', id)).catch((err) => {
      console.warn('Lỗi xóa tài liệu trên Firestore:', err);
    });
  }

  return next;
}

/**
 * Tải xuống tài liệu thực (hỗ trợ Data URL và HTTP URL)
 */
export function triggerDocumentDownload(item: LibraryItem): void {
  if (item.fileUrl && (item.fileUrl.startsWith('data:') || item.fileUrl.startsWith('http'))) {
    const a = document.createElement('a');
    a.href = item.fileUrl;
    a.download = item.name;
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
