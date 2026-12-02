import { LibraryItem } from '@/types';
import { supabase, isSupabaseConfigured } from '@/supabase/config';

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
  if (!isSupabaseConfigured) return local;

  try {
    const { data, error } = await supabase
      .from('library_items')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return local;
    }

    const mapped: LibraryItem[] = data.map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category || 'Tài liệu',
      subject: row.subject || 'Chung',
      fileUrl: row.file_url || '',
      storagePath: `library/${row.category || 'Tài liệu'}/${row.name}`,
      fileType: row.name?.split('.').pop() || 'pdf',
      fileSize: Number(row.size) || 0,
      description: row.description || '',
      uploadedBy: row.uploaded_by || 'Ban Cán Sự 11A10',
      uploadedAt: row.uploaded_at || '',
      downloads: 0,
    }));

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

  if (isSupabaseConfigured) {
    supabase
      .from('library_items')
      .upsert({
        id: item.id,
        name: item.name,
        category: item.category,
        subject: item.subject,
        size: String(item.fileSize || 0),
        file_url: item.fileUrl || '',
        description: item.description || '',
        uploaded_by: item.uploadedBy,
        uploaded_at: String(item.uploadedAt),
      })
      .then(({ error }) => {
        if (error) console.warn('Lỗi lưu tài liệu lên Supabase:', error.message);
      });
  }

  return next;
}

export function deleteLibraryItemFromStorage(id: string): LibraryItem[] {
  const current = loadLibraryFromStorage();
  const next = current.filter((it) => it.id !== id);
  saveLibraryToStorage(next);

  if (isSupabaseConfigured) {
    supabase
      .from('library_items')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) console.warn('Lỗi xóa tài liệu trên Supabase:', error.message);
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
